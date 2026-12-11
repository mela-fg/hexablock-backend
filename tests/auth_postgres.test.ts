import { randomBytes, randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import request from 'supertest';
import { expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { ConflictError } from '../src/application/auth_errors.js';
import { User } from '../src/domain/user.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PostgresUserRepository } from '../src/infrastructure/persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from '../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../src/infrastructure/security/jwt_token_provider.js';

const connectionString = process.env.AUTH_TEST_DATABASE_URL;

it.skipIf(!connectionString)('should_preserve_user_when_login_uses_a_new_database_connection', async () => {
  // Arrange
  const writer = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const reader = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const writeUsers = new PostgresUserRepository(writer);
  const readUsers = new PostgresUserRepository(reader);
  const hasher = new Argon2PasswordHasher();
  const tokens = new JwtTokenProvider(randomBytes(32).toString('hex'), 3600);
  const credentials = { email: `player-${randomUUID()}@example.com`, password: 'test-password' };

  try {
    // Act
    const registered = await request(createApp({ users: writeUsers, hasher, tokens }))
      .post('/auth/register').send(credentials).expect(201);
    await writer.$disconnect();
    const loggedIn = await request(createApp({ users: readUsers, hasher, tokens }))
      .post('/auth/login').send(credentials).expect(200);
    const saved = await readUsers.findByEmail(credentials.email);

    // Assert
    expect(loggedIn.body.data.userId).toBe(registered.body.data.userId);
    expect(saved).toMatchObject({
      id: registered.body.data.userId,
      email: credentials.email,
      passwordHash: expect.stringMatching(/^\$argon2id\$/),
      createdAt: expect.any(Date),
    });
    const duplicate = new User(randomUUID(), credentials.email, await hasher.hash(credentials.password), new Date());
    await expect(readUsers.save(duplicate)).rejects.toBeInstanceOf(ConflictError);
  } finally {
    await Promise.all([reader.$disconnect(), writer.$disconnect()]);
  }
});
