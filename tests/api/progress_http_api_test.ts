import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { FakePasswordHasher } from '../doubles/fake_password_hasher.js';
import { InMemoryProgressRepository } from '../doubles/in_memory_progress_repository.js';
import { InMemoryUserRepository } from '../doubles/in_memory_user_repository.js';
import { SpyLogger } from '../doubles/spy_logger.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { ProgressMother } from '../mothers/progress_mother.js';

export class ProgressHttpApiTest {
  private readonly tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
  private readonly progress = new InMemoryProgressRepository();
  private readonly app = createApp({
    users: new InMemoryUserRepository(),
    hasher: new FakePasswordHasher(),
    tokens: this.tokens,
    progress: this.progress,
    logger: new SpyLogger(),
  });
  private response!: Response;
  private readonly owner = ProgressMother.query().userId;
  private readonly otherUser = 'user-002';

  async given_saved_progress(): Promise<void> {
    await this.progress.upsert(ProgressMother.record());
  }

  async when_querying_progress(gameId: string = ProgressMother.query().gameId, userId = this.owner): Promise<void> {
    this.response = await request(this.app).get('/progress').query({ gameId, userId: this.owner })
      .set('Authorization', this.bearer(userId));
  }

  async when_saving_progress(body = ProgressMother.httpBody()): Promise<void> {
    this.response = await request(this.app).put('/progress')
      .set('Authorization', this.bearer(this.owner))
      .send({ ...body, userId: this.otherUser });
  }

  async when_requesting_without_valid_jwt(method: 'get' | 'put', credential: 'missing' | 'invalid'): Promise<void> {
    const call = request(this.app)[method]('/progress');
    if (credential === 'invalid') call.set('Authorization', 'Bearer invalid-token');
    this.response = await call;
  }

  then_should_find_no_progress(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({ success: true, data: null, message: 'No progress found' });
  }

  async then_should_store_only_for_verified_user(): Promise<void> {
    this.then_should_return_progress(ProgressMother.httpBody());
    const gameId = ProgressMother.query().gameId;
    await expect(this.progress.findByUser(this.owner, gameId)).resolves.toMatchObject({ userId: this.owner });
    await expect(this.progress.findByUser(this.otherUser, gameId)).resolves.toBeNull();
  }

  then_should_merge_progress(): void {
    this.then_should_return_progress(ProgressMother.httpBody({
      completedLevels: ['level-1', 'level-2'],
      starsByLevel: { 'level-1': 3, 'level-2': 2 },
    }));
  }

  then_should_reject(status: number, message: string): void {
    expect(this.response.status).toBe(status);
    expect(this.response.body).toEqual({ success: false, data: null, message });
  }

  private bearer(userId: string): string {
    return `Bearer ${this.tokens.sign({ sub: userId })}`;
  }

  private then_should_return_progress(body: ReturnType<typeof ProgressMother.httpBody>): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({
      success: true,
      data: { ...body, userId: this.owner, updatedAt: expect.stringMatching(/^\d{4}-.*Z$/) },
      message: 'Progress saved',
    });
  }
}
