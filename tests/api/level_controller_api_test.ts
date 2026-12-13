import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { GameId } from '../../src/domain/game_id.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { FakePasswordHasher } from '../doubles/fake_password_hasher.js';
import { InMemoryLevelRepository } from '../doubles/in_memory_level_repository.js';
import { InMemoryUserRepository } from '../doubles/in_memory_user_repository.js';
import { SpyLogger } from '../doubles/spy_logger.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { LevelMother } from '../mothers/level_mother.js';

export class LevelControllerApiTest {
  private readonly levels = new InMemoryLevelRepository();
  private readonly tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
  private readonly app = createApp({
    users: new InMemoryUserRepository(),
    hasher: new FakePasswordHasher(),
    tokens: this.tokens,
    levels: this.levels,
    logger: new SpyLogger(),
  });
  private response!: Response;

  async given_levels_for_two_variants(): Promise<void> {
    await this.levels.upsert(LevelMother.record());
    await this.levels.upsert(LevelMother.record({ gameId: GameId.hexaSort, version: 2 }));
  }

  async when_listing(gameId: string = LevelMother.query().gameId): Promise<void> {
    this.response = await request(this.app).get('/levels').query({ gameId });
  }

  async when_reading(gameId: string = LevelMother.query().gameId, levelId = LevelMother.query().levelId): Promise<void> {
    this.response = await request(this.app).get(`/levels/${encodeURIComponent(levelId)}`).query({ gameId });
  }

  async when_requesting_write_with_player_jwt(method: 'post' | 'put'): Promise<void> {
    const token = this.tokens.sign({ sub: 'player' });
    this.response = await request(this.app)[method]('/levels')
      .set('Authorization', `Bearer ${token}`).send(LevelMother.input());
  }

  then_should_list_only_target_game(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({
      success: true, data: [LevelMother.input()], message: 'Levels retrieved',
    });
  }

  then_should_list_no_levels(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({ success: true, data: [], message: 'Levels retrieved' });
  }

  then_should_return_requested_level(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({
      success: true, data: LevelMother.input({ gameId: GameId.hexaSort, version: 2 }), message: 'Level retrieved',
    });
  }

  then_should_reject(status: number, message: string): void {
    expect(this.response.status).toBe(status);
    expect(this.response.body).toEqual({ success: false, data: null, message });
  }

  async then_should_not_expose_write(): Promise<void> {
    expect(this.response.status).toBe(404);
    await expect(this.levels.listByGame(LevelMother.query().gameId)).resolves.toEqual([]);
  }
}
