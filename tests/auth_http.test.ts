import { randomBytes } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { AuthMiddleware } from '../src/adapters/middleware/auth_middleware.js';
import { errorMiddleware } from '../src/adapters/middleware/error_middleware.js';
import { ConflictError } from '../src/application/auth_errors.js';
import type { IUserRepository } from '../src/application/ports/i_user_repository.js';
import type { User } from '../src/domain/user.js';
import { Argon2PasswordHasher } from '../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../src/infrastructure/security/jwt_token_provider.js';

const credentials = { email: 'player@example.com', password: 'example-password' };

class MemoryUsers implements IUserRepository {
  private readonly users = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    return this.users.get(email) ?? null;
  }

  async save(user: User): Promise<User> {
    if (this.users.has(user.email)) throw new ConflictError('Email already registered');
    this.users.set(user.email, user);
    return user;
  }
}

function setup(users = new MemoryUsers()) {
  const secret = randomBytes(32).toString('hex');
  const tokens = new JwtTokenProvider(secret, 3600);
  const app = createApp({ users, hasher: new Argon2PasswordHasher(), tokens });

  return { app, users, secret, tokens };
}

describe('Authentication HTTP', () => {
  it('should_return_safe_session_when_registration_succeeds', async () => {
    // Arrange
    const { app, users, tokens } = setup();

    // Act
    const response = await request(app).post('/auth/register')
      .send({ ...credentials, email: ' PLAYER@Example.com ' });
    const saved = await users.findByEmail(credentials.email);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      message: 'User registered successfully',
      data: { userId: saved?.id, email: credentials.email, accessToken: expect.any(String) },
    });
    expect(saved?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(tokens.verify(response.body.data.accessToken)).toEqual({ sub: saved?.id });
  });

  it('should_return_conflict_when_email_is_registered_concurrently', async () => {
    // Arrange
    const { app } = setup();

    // Act
    const responses = await Promise.all([
      request(app).post('/auth/register').send(credentials),
      request(app).post('/auth/register').send({ ...credentials, email: credentials.email.toUpperCase() }),
    ]);

    // Assert
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(responses.find(({ status }) => status === 409)?.body).toEqual({
      success: false, data: null, message: 'Email already registered',
    });
  });

  it.each([
    ['password_is_too_short', { ...credentials, password: 'short' }],
    ['email_is_invalid', { ...credentials, email: 'invalid-email' }],
  ])('should_return_bad_request_when_%s', async (_condition, payload) => {
    // Arrange
    const { app } = setup();

    // Act
    const response = await request(app).post('/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ success: false, data: null, message: 'Invalid registration data' });
  });

  it('should_return_bad_request_when_json_is_malformed', async () => {
    // Arrange
    const { app } = setup();

    // Act
    const response = await request(app).post('/auth/login').type('json').send('{"email":');

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ success: false, data: null, message: 'Invalid request body' });
  });

  it('should_return_safe_session_when_login_succeeds', async () => {
    // Arrange
    const { app, tokens } = setup();
    const registered = await request(app).post('/auth/register').send(credentials).expect(201);

    // Act
    const response = await request(app).post('/auth/login').send(credentials);

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'Login successful',
      data: {
        userId: registered.body.data.userId,
        email: credentials.email,
        accessToken: expect.any(String),
      },
    });
    expect(tokens.verify(response.body.data.accessToken)).toEqual({ sub: registered.body.data.userId });
  });

  it.each([
    ['password_is_wrong', { ...credentials, password: 'wrong-password' }],
    ['user_is_missing', { ...credentials, email: 'unknown@example.com' }],
  ])('should_return_unauthorized_when_%s', async (_condition, payload) => {
    // Arrange
    const { app } = setup();
    await request(app).post('/auth/register').send(credentials).expect(201);

    // Act
    const response = await request(app).post('/auth/login').send(payload);

    // Assert
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, data: null, message: 'Invalid email or password' });
  });

  it('should_hide_internal_details_when_repository_fails', async () => {
    // Arrange
    class FailingUsers extends MemoryUsers {
      override async findByEmail(): Promise<never> {
        throw new Error('Database connection details');
      }
    }
    const { app } = setup(new FailingUsers());

    // Act
    const response = await request(app).post('/auth/login').send(credentials);

    // Assert
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ success: false, data: null, message: 'Internal server error' });
  });
});

describe('Bearer authentication HTTP', () => {
  function setupProtectedRoute() {
    const { secret, tokens } = setup();
    const app = express();
    app.use(express.json());
    app.post('/protected', new AuthMiddleware(tokens).authenticate, (_request, response) => {
      response.json({ success: true, data: { userId: response.locals.userId }, message: 'OK' });
    });
    app.use(errorMiddleware);
    return { app, secret, tokens };
  }

  it('should_use_verified_subject_when_request_sends_another_user_id', async () => {
    // Arrange
    const { app, tokens } = setupProtectedRoute();
    const token = tokens.sign({ sub: 'verified-user' });

    // Act
    const response = await request(app).post('/protected')
      .set('Authorization', `Bearer ${token}`).send({ userId: 'client-value' });

    // Assert
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ userId: 'verified-user' });
  });

  it.each(['invalid', 'altered', 'expired', 'wrong_algorithm', 'missing_expiration', 'invalid_subject'] as const)(
    'should_return_unauthorized_when_jwt_is_%s', async (condition) => {
      // Arrange
      const { app, secret } = setupProtectedRoute();
      const tokens = {
        invalid: 'invalid',
        altered: jwt.sign({ sub: 'user' }, randomBytes(32), { algorithm: 'HS256', expiresIn: 60 }),
        expired: jwt.sign({ sub: 'user' }, secret, { algorithm: 'HS256', expiresIn: -60 }),
        wrong_algorithm: jwt.sign({ sub: 'user' }, secret, { algorithm: 'HS384', expiresIn: 60 }),
        missing_expiration: jwt.sign({ sub: 'user' }, secret, { algorithm: 'HS256' }),
        invalid_subject: jwt.sign({ sub: 123 }, secret, { algorithm: 'HS256', expiresIn: 60 }),
      };

      // Act
      const response = await request(app).post('/protected')
        .set('Authorization', `Bearer ${tokens[condition]}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ success: false, data: null, message: 'Invalid or expired token' });
    },
  );
});
