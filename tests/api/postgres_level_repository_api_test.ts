import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { LevelVersionConflictError } from '../../src/application/ports/i_level_repository.js';
import { UpsertLevelUseCase } from '../../src/application/use_cases/upsert_level_use_case.js';
import { GameId } from '../../src/domain/game_id.js';
import type { LevelRecord } from '../../src/domain/level_record.js';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { PostgresLevelRepository } from '../../src/infrastructure/persistence/postgres_level_repository.js';
import { PostgresUserRepository } from '../../src/infrastructure/persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { JwtTokenProvider } from '../../src/infrastructure/security/jwt_token_provider.js';
import { AuthMother } from '../mothers/auth_mother.js';
import { LevelMother } from '../mothers/level_mother.js';

export class PostgresLevelRepositoryApiTest {
  private readonly clients: PrismaClient[] = [];
  private writer!: UpsertLevelUseCase;
  private otherWriter!: UpsertLevelUseCase;
  private app!: ReturnType<typeof createApp>;
  private readonly levelId = randomUUID();
  private conflicts!: PromiseSettledResult<LevelRecord>[];
  private updates!: [PromiseSettledResult<LevelRecord>, PromiseSettledResult<LevelRecord>];
  private listed!: Response;
  private read!: Response;
  private otherVariant!: Response;
  private readonly latest = LevelMother.record({
    levelId: this.levelId,
    version: 4,
    definition: { fixture: ["test's nested JSON", { values: [0, null, true] }] },
  });

  async given_two_connections_and_existing_level(connectionString: string): Promise<void> {
    if (new URL(connectionString).pathname !== '/hexablock_progress_test') {
      throw new Error('LEVEL_TEST_DATABASE_URL must target the disposable hexablock_progress_test database');
    }
    for (let index = 0; index < 2; index++) {
      this.clients.push(new PrismaClient({ adapter: new PrismaPg({ connectionString }) }));
    }
    const reader = new PostgresLevelRepository(this.clients[1]);
    this.writer = new UpsertLevelUseCase(new PostgresLevelRepository(this.clients[0]));
    this.otherWriter = new UpsertLevelUseCase(reader);
    this.app = createApp({
      users: new PostgresUserRepository(this.clients[1]),
      hasher: new Argon2PasswordHasher(),
      tokens: new JwtTokenProvider(AuthMother.jwtSecret(), 3600),
      levels: reader,
      logger: { info() {}, error() {} },
    });

    const initial = LevelMother.record({ levelId: this.levelId, version: 2 });
    await this.writer.execute(initial);
    await this.writer.execute(LevelMother.record({ levelId: this.levelId, gameId: GameId.hexaSort }));
  }

  async when_competing_versions_are_written_and_levels_are_read(): Promise<void> {
    this.conflicts = await Promise.allSettled([1, 2].map((version) => this.writer.execute(
      LevelMother.record({ levelId: this.levelId, version, definition: { obsolete: true } }),
    )));
    this.updates = await Promise.allSettled([
      this.writer.execute(this.latest),
      this.otherWriter.execute(LevelMother.record({ levelId: this.levelId, version: 3 })),
    ]);
    await this.clients[0].$disconnect();

    const path = `/levels/${this.levelId}`;
    this.read = await request(this.app).get(path).query({ gameId: this.latest.gameId });
    this.listed = await request(this.app).get('/levels').query({ gameId: this.latest.gameId });
    this.otherVariant = await request(this.app).get(path).query({ gameId: GameId.hexaSort });
  }

  then_should_read_latest_json_and_keep_variants_separate(): void {
    for (const result of this.conflicts) {
      expect(result).toMatchObject({ status: 'rejected', reason: expect.any(LevelVersionConflictError) });
    }
    expect(this.updates[0]).toEqual({ status: 'fulfilled', value: this.latest });
    if (this.updates[1].status === 'rejected') {
      expect(this.updates[1].reason).toBeInstanceOf(LevelVersionConflictError);
    }
    expect(this.read.status).toBe(200);
    expect(this.read.body).toEqual({ success: true, data: this.latest, message: 'Level retrieved' });
    expect(this.listed.status).toBe(200);
    expect(this.listed.body.data.filter((level: LevelRecord) => level.levelId === this.levelId)).toEqual([this.latest]);
    expect(this.otherVariant.status).toBe(200);
    expect(this.otherVariant.body.data).toEqual(LevelMother.input({
      gameId: GameId.hexaSort, levelId: this.levelId,
    }));
  }

  async dispose(): Promise<void> {
    await Promise.all(this.clients.map((client) => client.$disconnect()));
  }
}
