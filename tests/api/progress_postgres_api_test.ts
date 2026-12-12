import { PrismaPg } from '@prisma/adapter-pg';
import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { PostgresProgressRepository } from '../../src/infrastructure/persistence/postgres_progress_repository.js';
import { PostgresUserRepository } from '../../src/infrastructure/persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { ProgressMother } from '../mothers/progress_mother.js';

export class ProgressPostgresApiTest {
  private clients: PrismaClient[] = [];
  private apps!: ReturnType<typeof createApp>[];
  private authorization!: string;
  private userId!: string;
  private writes: Response[] = [];
  private read!: Response;
  private readonly gameId = ProgressMother.query().gameId;

  async given_isolated_postgres_and_registered_player(connectionString: string): Promise<void> {
    if (new URL(connectionString).pathname !== '/hexablock_progress_test') {
      throw new Error('PROGRESS_TEST_DATABASE_URL must target the disposable hexablock_progress_test database');
    }

    this.clients = Array.from({ length: 2 }, () => new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    }));
    const tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
    const hasher = new Argon2PasswordHasher();
    this.apps = this.clients.map((client) => createApp({
      users: new PostgresUserRepository(client),
      progress: new PostgresProgressRepository(client),
      tokens,
      hasher,
      logger: { info() {}, error() {} },
    }));

    const registered = await request(this.apps[0]).post('/auth/register')
      .send(AuthMother.uniqueHttpCredentials()).expect(201);
    this.userId = registered.body.data.userId;
    this.authorization = `Bearer ${registered.body.data.accessToken}`;
  }

  async when_sending_parallel_updates_from_separate_connections(): Promise<void> {
    const firstBatch = await Promise.all([
      this.put(0, ProgressMother.httpBody({
        bestScore: 3_000_000_000, completedLevels: ['level-1'], starsByLevel: { 'level-1': 3 },
      })),
      this.put(1, ProgressMother.httpBody({
        bestScore: 10, completedLevels: ['level-2'], starsByLevel: { 'level-1': 1, 'level-2': 2 },
      })),
    ]);
    const secondBatch = await Promise.all([
      this.put(0, ProgressMother.httpBody({
        bestScore: 20, completedLevels: ['level-3'], starsByLevel: { 'level-3': 1 },
      })),
      this.put(1, ProgressMother.httpBody({
        bestScore: 30, completedLevels: ['level-4'], starsByLevel: { 'level-4': 2 },
      })),
    ]);
    this.writes = [...firstBatch, ...secondBatch];

    await this.clients[0].$disconnect();
    this.read = await request(this.apps[1]).get('/progress').query({ gameId: this.gameId })
      .set('Authorization', this.authorization);
  }

  async then_should_preserve_all_achievements_in_one_row(): Promise<void> {
    expect(this.writes.map(({ status }) => status)).toEqual([200, 200, 200, 200]);
    expect(this.read.status).toBe(200);
    expect(this.read.body).toEqual({
      success: true,
      data: {
        userId: this.userId,
        gameId: this.gameId,
        bestScore: 3_000_000_000,
        completedLevels: expect.arrayContaining(['level-1', 'level-2', 'level-3', 'level-4']),
        starsByLevel: { 'level-1': 3, 'level-2': 2, 'level-3': 1, 'level-4': 2 },
        updatedAt: expect.stringMatching(/^\d{4}-.*Z$/),
      },
      message: 'Progress found',
    });
    expect(this.read.body.data.completedLevels).toHaveLength(4);
    await expect(this.clients[1].playerProgress.count({
      where: { userId: this.userId, gameId: this.gameId },
    })).resolves.toBe(1);
  }

  async dispose(): Promise<void> {
    await Promise.all(this.clients.map((client) => client.$disconnect()));
  }

  private put(index: number, body: ReturnType<typeof ProgressMother.httpBody>) {
    return request(this.apps[index]).put('/progress').set('Authorization', this.authorization).send(body);
  }
}
