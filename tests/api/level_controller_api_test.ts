import request, { type Response } from 'supertest';
import { expect, vi } from 'vitest';

import { createApp } from '../../src/app.js';
import type { ILevelRepository } from '../../src/application/ports/i_level_repository.js';
import { GameId } from '../../src/domain/game_id.js';
import type { LevelRecord } from '../../src/domain/level_record.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { LevelMother } from '../mothers/level_mother.js';

export class LevelControllerApiTest {
  private readonly fixtures: LevelRecord[] = [];
  private readonly levels: ILevelRepository = {
    listByGame: vi.fn(async (gameId) => this.fixtures.filter((level) => level.gameId === gameId)),
    get: vi.fn(async (gameId, levelId) =>
      this.fixtures.find((level) => level.gameId === gameId && level.levelId === levelId) ?? null),
    upsert: vi.fn(),
  };
  private readonly tokens = new JwtTokenProvider(AuthMother.jwtSecret(), 3600);
  private readonly app = createApp({
    users: { findByEmail: async () => null, save: async (user) => user },
    hasher: new Argon2PasswordHasher(),
    tokens: this.tokens,
    levels: this.levels,
    logger: { info() {}, error() {} },
  });
  private response!: Response;

  given_levels_for_two_variants(): void {
    this.fixtures.push(LevelMother.record(), LevelMother.record({ gameId: GameId.hexaSort, version: 2 }));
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

  then_should_not_expose_write(): void {
    expect(this.response.status).toBe(404);
    expect(this.levels.upsert).not.toHaveBeenCalled();
  }
}
