import express, { type Express } from 'express';
import request, { type Response } from 'supertest';
import { expect, vi } from 'vitest';

import type { ILogger } from '../../src/adapters/logging/i_logger.js';
import { AuthMiddleware } from '../../src/adapters/middleware/auth_middleware.js';
import { errorMiddleware } from '../../src/adapters/middleware/error_middleware.js';
import { createApp } from '../../src/app.js';
import { ConflictError } from '../../src/application/auth_errors.js';
import type { AuthRequest } from '../../src/application/models/auth_request.js';
import type { IUserRepository } from '../../src/application/ports/i_user_repository.js';
import type { User } from '../../src/domain/user.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother, type JwtTamperCondition } from '../mothers/auth_mother.js';

class MemoryUsers implements IUserRepository {
  private readonly users = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    return this.users.get(email) ?? null;
  }

  async save(user: User): Promise<User> {
    if (this.users.has(user.email)) {
      throw new ConflictError('Email already registered');
    }
    this.users.set(user.email, user);
    return user;
  }
}

class FailingUsers extends MemoryUsers {
  override async findByEmail(): Promise<never> {
    throw new Error('Database connection details');
  }
}

/**
 * Test API builder for HTTP authentication endpoints and Bearer middleware.
 */
export class AuthHttpApiTest {
  private app!: Express;
  private users!: MemoryUsers;
  private secret!: string;
  private tokens!: JwtTokenProvider;
  private logger!: ILogger;
  private registeredUserId: string | undefined;
  private response!: Response;
  private concurrentResponses!: Response[];
  private bearerToken!: string;

  private initApp(users = new MemoryUsers()): void {
    this.users = users;
    this.secret = AuthMother.jwtSecret();
    this.tokens = new JwtTokenProvider(this.secret, 3600);
    this.logger = { info: vi.fn(), error: vi.fn() };
    this.app = createApp({
      users: this.users,
      hasher: new Argon2PasswordHasher(),
      tokens: this.tokens,
      logger: this.logger,
    });
  }

  given_in_memory_auth_app(): void {
    this.initApp();
  }

  given_failing_user_repository(): void {
    this.initApp(new FailingUsers());
  }

  async given_existing_registered_user(): Promise<void> {
    this.initApp();
    const res = await request(this.app)
      .post('/auth/register')
      .send(AuthMother.httpCredentials())
      .expect(201);
    this.registeredUserId = res.body.data.userId;
  }

  given_protected_route_with_valid_token(sub = 'verified-user'): void {
    this.initApp();
    const protectedApp = express();
    protectedApp.use(express.json());
    protectedApp.post(
      '/protected',
      new AuthMiddleware(this.tokens).authenticate,
      (_req, res) => {
        res.json({
          success: true,
          data: { userId: res.locals.userId },
          message: 'OK',
        });
      },
    );
    protectedApp.use(errorMiddleware);
    this.app = protectedApp;
    this.bearerToken = this.tokens.sign({ sub });
  }

  given_protected_route_with_tampered_token(
    condition: JwtTamperCondition,
  ): void {
    this.given_protected_route_with_valid_token();
    this.bearerToken = AuthMother.tamperedJwt(condition, this.secret);
  }

  async when_registering(payload: Record<string, unknown>): Promise<void> {
    this.response = await request(this.app).post('/auth/register').send(payload);
  }

  async when_registering_concurrently(): Promise<void> {
    const creds = AuthMother.httpCredentials();
    this.concurrentResponses = await Promise.all([
      request(this.app).post('/auth/register').send(creds),
      request(this.app)
        .post('/auth/register')
        .send({ ...creds, email: creds.email.toUpperCase() }),
    ]);
  }

  async when_logging_in(payload: AuthRequest): Promise<void> {
    this.response = await request(this.app).post('/auth/login').send(payload);
  }

  async when_sending_malformed_login_json(): Promise<void> {
    this.response = await request(this.app)
      .post('/auth/login')
      .type('json')
      .send('{"email":');
  }

  async when_calling_protected_route(body?: Record<string, unknown>): Promise<void> {
    const req = request(this.app)
      .post('/protected')
      .set('Authorization', `Bearer ${this.bearerToken}`);
    this.response = body ? await req.send(body) : await req;
  }

  async then_should_return_registered_session_and_log(): Promise<void> {
    const saved = await this.users.findByEmail(AuthMother.defaultEmail);
    expect(this.response.status).toBe(201);
    expect(this.response.body).toEqual({
      success: true,
      message: 'User registered successfully',
      data: {
        userId: saved?.id,
        email: AuthMother.defaultEmail,
        accessToken: expect.any(String),
      },
    });
    expect(saved?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(this.tokens.verify(this.response.body.data.accessToken)).toEqual({
      sub: saved?.id,
    });
    expect(this.logger.info).toHaveBeenCalledWith(
      expect.stringContaining('RegisterUserUseCase'),
    );
  }

  then_should_reject_concurrent_duplicate_email(): void {
    expect(
      this.concurrentResponses.map(({ status }) => status).sort(),
    ).toEqual([201, 409]);
    expect(
      this.concurrentResponses.find(({ status }) => status === 409)?.body,
    ).toEqual({
      success: false,
      data: null,
      message: 'Email already registered',
    });
  }

  then_should_return_logged_in_session_and_log(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({
      success: true,
      message: 'Login successful',
      data: {
        userId: this.registeredUserId,
        email: AuthMother.defaultEmail,
        accessToken: expect.any(String),
      },
    });
    expect(this.tokens.verify(this.response.body.data.accessToken)).toEqual({
      sub: this.registeredUserId,
    });
    expect(this.logger.info).toHaveBeenCalledWith(
      expect.stringContaining('LoginUseCase'),
    );
  }

  then_should_return_error(status: number, message: string): void {
    expect(this.response.status).toBe(status);
    expect(this.response.body).toEqual({
      success: false,
      data: null,
      message,
    });
  }

  then_should_log_error_and_mask_internal_details(): void {
    this.then_should_return_error(500, 'Internal server error');
    expect(this.logger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed LoginUseCase'),
      expect.any(Error),
    );
  }

  then_should_expose_verified_subject(expectedUserId = 'verified-user'): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body.data).toEqual({ userId: expectedUserId });
  }
}
