import { PrismaPg } from '@prisma/adapter-pg';
import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { ConflictError } from '../../src/application/auth_errors.js';
import type { RegisterUserRequest } from '../../src/application/models/register_user_request.js';
import type { User } from '../../src/domain/user.js';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { PostgresUserRepository } from '../../src/infrastructure/persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother } from '../mothers/auth_mother.js';

/**
 * Test API builder for PostgreSQL + Prisma user persistence integration tests.
 */
export class AuthPostgresApiTest {
  private writer!: PrismaClient;
  private reader!: PrismaClient;
  private writeUsers!: PostgresUserRepository;
  private readUsers!: PostgresUserRepository;
  private hasher!: Argon2PasswordHasher;
  private tokens!: JwtTokenProvider;
  private credentials!: RegisterUserRequest;
  private registeredResponse!: Response;
  private loginResponse!: Response;
  private competingWrites!: PromiseSettledResult<User>[];
  private savedUser: User | null = null;

  given_postgres_connection(connectionString: string): void {
    this.writer = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });
    this.reader = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });
    this.writeUsers = new PostgresUserRepository(this.writer);
    this.readUsers = new PostgresUserRepository(this.reader);
    this.hasher = new Argon2PasswordHasher();
    this.tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
    this.credentials = AuthMother.uniqueHttpCredentials();
  }

  async when_registering_and_reconnecting_for_login(): Promise<void> {
    this.registeredResponse = await request(
      createApp({
        users: this.writeUsers,
        hasher: this.hasher,
        tokens: this.tokens,
      }),
    )
      .post('/auth/register')
      .send(this.credentials)
      .expect(201);
    await this.writer.$disconnect();

    this.loginResponse = await request(
      createApp({
        users: this.readUsers,
        hasher: this.hasher,
        tokens: this.tokens,
      }),
    )
      .post('/auth/login')
      .send({ email: this.credentials.email, password: this.credentials.password })
      .expect(200);
    this.savedUser = await this.readUsers.findByEmail(this.credentials.email);
  }

  async then_should_preserve_user_and_reject_duplicate_email(): Promise<void> {
    expect(this.loginResponse.body.data.userId).toBe(
      this.registeredResponse.body.data.userId,
    );
    expect(this.savedUser).toMatchObject({
      id: this.registeredResponse.body.data.userId,
      email: this.credentials.email,
      username: this.credentials.username,
      passwordHash: expect.stringMatching(/^\$argon2id\$/),
      createdAt: expect.any(Date),
    });
    expect(this.loginResponse.body.data.username).toBe(this.credentials.username);
    const candidate = AuthMother.uniqueHttpCredentials();
    const duplicate = AuthMother.user({ ...candidate, id: AuthMother.uuid(), email: this.credentials.email });
    await expect(this.readUsers.save(duplicate)).rejects.toBeInstanceOf(
      ConflictError,
    );
  }

  async when_saving_the_same_username_on_two_connections(): Promise<void> {
    const left = AuthMother.uniqueHttpCredentials();
    const right = AuthMother.uniqueHttpCredentials();
    const first = AuthMother.user({ ...left, id: AuthMother.uuid() });
    const second = AuthMother.user({ ...right, id: AuthMother.uuid(), username: first.username });
    this.competingWrites = await Promise.allSettled([
      this.writeUsers.save(first),
      this.readUsers.save(second),
    ]);
  }

  then_should_report_one_username_conflict(): void {
    expect(this.competingWrites.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    const rejected = this.competingWrites.find((result) => result.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(ConflictError);
    expect(rejected?.reason.message).toBe('Username already registered');
  }

  async dispose(): Promise<void> {
    await Promise.all([this.reader.$disconnect(), this.writer.$disconnect()]);
  }
}
