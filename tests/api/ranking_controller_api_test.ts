import request, { type Response } from 'supertest';
import { expect, vi } from 'vitest';

import { createApp } from '../../src/app.js';
import type { IScoreRepository } from '../../src/application/ports/i_score_repository.js';
import type { ScoreRecord } from '../../src/domain/score_record.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class RankingControllerApiTest {
  private readonly tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
  private readonly scores: IScoreRepository = {
    save: vi.fn(async (record) => record),
    query: vi.fn(async () => []),
  };
  private readonly app = createApp({
    scores: this.scores,
    users: { findByEmail: async () => null, save: async (user) => user },
    hasher: new Argon2PasswordHasher(),
    tokens: this.tokens,
    logger: { info() {}, error() {} },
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
    expect(this.scores.save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      id: this.response.body.data.id,
      userId: ScoreMother.playerId,
      achievedAt: new Date(this.response.body.data.achievedAt),
    }));
  }

  then_should_return_empty_leaderboard(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({ success: true, data: [], message: 'Leaderboard retrieved' });
    expect(this.scores.query).toHaveBeenCalledExactlyOnceWith(ScoreMother.query().gameId, undefined);
  }

  then_should_reject(status: number, message: string): void {
    expect(this.response.status).toBe(status);
    expect(this.response.body).toEqual({ success: false, data: null, message });
    expect(this.scores.save).not.toHaveBeenCalled();
    expect(this.scores.query).not.toHaveBeenCalled();
  }
}
