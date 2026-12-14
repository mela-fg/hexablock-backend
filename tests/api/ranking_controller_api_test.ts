import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { FakePasswordHasher } from '../doubles/fake_password_hasher.js';
import { InMemoryScoreRepository } from '../doubles/in_memory_score_repository.js';
import { InMemoryUserRepository } from '../doubles/in_memory_user_repository.js';
import { SpyLogger } from '../doubles/spy_logger.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class RankingControllerApiTest {
  private readonly tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
  private readonly scores = new InMemoryScoreRepository(new Map([[ScoreMother.playerId, ScoreMother.username]]));
  private readonly app = createApp({
    scores: this.scores,
    users: new InMemoryUserRepository(),
    hasher: new FakePasswordHasher(),
    tokens: this.tokens,
    logger: new SpyLogger(),
  });
  private response!: Response;
  private authorization?: string;
  private submittedGame?: string;

  given_authentication(credential: 'valid' | 'invalid' | 'missing'): void {
    if (credential === 'valid') {
      this.authorization = `Bearer ${this.tokens.sign({ sub: ScoreMother.playerId })}`;
    } else if (credential === 'invalid') {
      this.authorization = 'Bearer invalid-token';
    }
  }

  async when_submitting(body = ScoreMother.body()): Promise<void> {
    this.submittedGame = body.gameId;
    const call = request(this.app).post('/leaderboard').send({ ...body, ...ScoreMother.forgedMetadata() });
    if (this.authorization) call.set('Authorization', this.authorization);
    this.response = await call;
  }

  async when_reading(gameId: string = ScoreMother.query().gameId): Promise<void> {
    this.response = await request(this.app).get('/leaderboard').query({ gameId });
  }

  then_should_save_score_with_server_metadata(): void {
    expect(this.response.status).toBe(201);
    expect(this.response.body).toEqual({
      success: true,
      data: {
        ...ScoreMother.body(),
        gameId: this.submittedGame,
        id: expect.stringMatching(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i),
        userId: ScoreMother.playerId,
        levelId: null,
        achievedAt: expect.stringMatching(/^\d{4}-.*Z$/),
      },
      message: 'Score submitted',
    });
    expect(this.response.body.data.achievedAt).not.toBe(ScoreMother.forgedMetadata().achievedAt);

    const savedScores = this.scores.all();
    expect(savedScores).toHaveLength(1);
    expect(savedScores[0]).toMatchObject({
      id: this.response.body.data.id,
      userId: ScoreMother.playerId,
      gameId: this.submittedGame,
      score: ScoreMother.body().score,
      achievedAt: new Date(this.response.body.data.achievedAt),
    });
  }

  async given_ranked_submission(): Promise<void> {
    await this.scores.save(ScoreMother.record());
  }

  then_should_return_public_username(): void {
    expect(this.response.status).toBe(200);
    const score = ScoreMother.record();
    expect(this.response.body).toEqual({
      success: true,
      data: [{
        id: score.id, userId: score.userId, username: ScoreMother.username,
        gameId: score.gameId, levelId: score.levelId ?? null,
        score: score.score, achievedAt: score.achievedAt.toISOString(),
      }],
      message: 'Leaderboard retrieved',
    });
  }

  then_should_return_empty_leaderboard(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({ success: true, data: [], message: 'Leaderboard retrieved' });
  }

  then_should_reject(status: number, message: string): void {
    expect(this.response.status).toBe(status);
    expect(this.response.body).toEqual({ success: false, data: null, message });
    expect(this.scores.all()).toHaveLength(0);
  }
}
