import { LevelVersionConflictError, type ILevelRepository } from '../../application/ports/i_level_repository.js';
import { isGameId, type GameId } from '../../domain/game_id.js';
import { LevelRecord } from '../../domain/level_record.js';
import type { GameLevel, PrismaClient } from '../../generated/prisma/client.js';

function toDomain({ gameId, levelId, version, definition }: GameLevel): LevelRecord {
  if (!isGameId(gameId)) throw new Error('Invalid stored level game ID');

  return new LevelRecord({ gameId, levelId, version: Number(version), definition });
}

export class PostgresLevelRepository implements ILevelRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByGame(gameId: GameId): Promise<LevelRecord[]> {
    const rows = await this.prisma.gameLevel.findMany({ where: { gameId }, orderBy: { levelId: 'asc' } });
    return rows.map(toDomain);
  }

  async get(gameId: GameId, levelId: string): Promise<LevelRecord | null> {
    const row = await this.prisma.gameLevel.findUnique({
      where: { gameId_levelId: { gameId, levelId } },
    });
    return row ? toDomain(row) : null;
  }

  async upsert({ gameId, levelId, version, definition }: LevelRecord): Promise<LevelRecord> {
    // PostgreSQL locks the conflicting row and evaluates the version against its current value.
    const [saved] = await this.prisma.$queryRaw<GameLevel[]>`
      INSERT INTO "GameLevel" ("gameId", "levelId", "version", "definition")
      VALUES (${gameId}, ${levelId}, ${BigInt(version)}, ${JSON.stringify(definition)}::jsonb)
      ON CONFLICT ("gameId", "levelId") DO UPDATE
        SET "version" = EXCLUDED."version", "definition" = EXCLUDED."definition"
        WHERE "GameLevel"."version" < EXCLUDED."version"
      RETURNING "gameId", "levelId", "version", "definition"
    `;
    if (!saved) throw new LevelVersionConflictError();

    return toDomain(saved);
  }
}
