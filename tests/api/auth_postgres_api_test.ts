import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { ConflictError } from '../../src/application/auth_errors.js';
import type { AuthRequest } from '../../src/application/models/auth_request.js';
import { User } from '../../src/domain/user.js';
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
  private credentials!: AuthRequest;
  private registeredResponse!: Response;
  private loginResponse!: Response;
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
      .send(this.credentials)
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
      passwordHash: expect.stringMatching(/^\$argon2id\$/),
      createdAt: expect.any(Date),
    });
    const duplicate = new User(
      randomUUID(),
      this.credentials.email,
      await this.hasher.hash(this.credentials.password),
      new Date(),
    );
    await expect(this.readUsers.save(duplicate)).rejects.toBeInstanceOf(
      ConflictError,
    );
  }

  async dispose(): Promise<void> {
    await Promise.all([this.reader.$disconnect(), this.writer.$disconnect()]);
  }
}
