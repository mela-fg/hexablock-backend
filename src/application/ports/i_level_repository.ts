import type { GameId } from '../../domain/game_id.js';
import type { LevelRecord } from '../../domain/level_record.js';

export class LevelVersionConflictError extends Error {
  constructor() {
    super('Level version must be greater than the stored version');
  }
}

export interface ILevelRepository {
  listByGame(gameId: GameId): Promise<LevelRecord[]>;
  get(gameId: GameId, levelId: string): Promise<LevelRecord | null>;

  /** Inserts a level or atomically replaces it only with a strictly greater version. */
  upsert(record: LevelRecord): Promise<LevelRecord>;
}
