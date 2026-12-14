import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { PostgresScoreRepository } from '../../src/infrastructure/persistence/postgres_score_repository.js';
import { PostgresUserRepository } from '../../src/infrastructure/persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class PostgresScoreRepositoryApiTest {
  private readonly clients: PrismaClient[] = [];
  private apps!: ReturnType<typeof createApp>[];
  private authorization!: string;
  private userId!: string;
  private username!: string;
  private readonly levelId = randomUUID();
  private expectedFirstIds!: string[];
  private submission!: Response;
  private ranked!: Response;
  private global!: Response;

  async given_ranked_scores_in_an_isolated_database(connectionString: string): Promise<void> {
    if (new URL(connectionString).pathname !== '/hexablock_progress_test') {
      throw new Error('LEADERBOARD_TEST_DATABASE_URL must target the disposable hexablock_progress_test database');
    }

    const tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
    const hasher = new Argon2PasswordHasher();
    for (let index = 0; index < 2; index++) {
      this.clients.push(new PrismaClient({ adapter: new PrismaPg({ connectionString }) }));
    }
    this.apps = this.clients.map((client) => createApp({
      users: new PostgresUserRepository(client),
      scores: new PostgresScoreRepository(client),
      tokens,
      hasher,
      logger: { info() {}, error() {} },
    }));

    const registered = await request(this.apps[0]).post('/auth/register')
      .send(AuthMother.uniqueHttpCredentials()).expect(201);
    this.userId = registered.body.data.userId;
    this.username = registered.body.data.username;
    this.authorization = `Bearer ${registered.body.data.accessToken}`;

    const { rows, expectedFirstIds } = ScoreMother.rankedCandidates(this.userId, this.levelId);
    this.expectedFirstIds = expectedFirstIds;
    await this.clients[0].playerScore.createMany({
      data: rows.map(({ id, userId, gameId, levelId, score, achievedAt }) => ({
        id, userId, gameId, levelId, score: BigInt(score), achievedAt,
      })),
    });
  }

  async when_submitting_and_reading_from_another_connection(): Promise<void> {
    this.submission = await request(this.apps[0]).post('/leaderboard')
      .set('Authorization', this.authorization)
      .send(ScoreMother.body({ levelId: this.levelId, score: 3_100_000_000 }));
    await this.clients[0].$disconnect();

    const gameId = ScoreMother.query().gameId;
    this.ranked = await request(this.apps[1]).get('/leaderboard').query({ gameId, levelId: this.levelId });
    this.global = await request(this.apps[1]).get('/leaderboard').query({ gameId });
  }

  then_should_persist_and_return_scoped_rankings(): void {
    expect(this.submission.status).toBe(201);
    const submitted = this.submission.body.data;
    expect(submitted).toMatchObject({ userId: this.userId, levelId: this.levelId, score: 3_100_000_000 });
    expect(this.ranked.status).toBe(200);
    expect(this.ranked.body.data).toHaveLength(100);
    const rankedSubmission = { ...submitted, username: this.username };
    expect(this.ranked.body.data[0]).toEqual(rankedSubmission);
    expect(this.ranked.body.data.every((entry: Record<string, unknown>) =>
      entry.username === this.username && !('email' in entry) && !('passwordHash' in entry))).toBe(true);
    expect(this.ranked.body.data.slice(1, 4).map(({ id }: { id: string }) => id)).toEqual(this.expectedFirstIds);
    expect(this.ranked.body.data.every(({ levelId }: { levelId: string }) => levelId === this.levelId)).toBe(true);
    expect(this.global.status).toBe(200);
    expect(this.global.body.data).toHaveLength(100);
    expect(this.global.body.data).toContainEqual(rankedSubmission);
    expect(this.global.body.data).toContainEqual(expect.objectContaining({
      score: 3_000_000_001,
      levelId: expect.not.stringMatching(this.levelId),
    }));
  }

  async dispose(): Promise<void> {
    await Promise.all(this.clients.map((client) => client.$disconnect()));
  }
}
