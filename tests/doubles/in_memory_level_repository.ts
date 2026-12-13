import { LevelVersionConflictError, type ILevelRepository } from '../../src/application/ports/i_level_repository.js';
import type { GameId } from '../../src/domain/game_id.js';
import type { LevelRecord } from '../../src/domain/level_record.js';

/**
 * In-memory fake level repository matching catalog ordering and version monotonicity.
 */
export class InMemoryLevelRepository implements ILevelRepository {
  private readonly records = new Map<string, LevelRecord>();

  private static key(gameId: GameId, levelId: string): string {
    return JSON.stringify([gameId, levelId]);
  }

  async listByGame(gameId: GameId): Promise<LevelRecord[]> {
    return [...this.records.values()]
      .filter((record) => record.gameId === gameId)
      .sort((left, right) => left.levelId.localeCompare(right.levelId));
  }

  async get(gameId: GameId, levelId: string): Promise<LevelRecord | null> {
    return this.records.get(InMemoryLevelRepository.key(gameId, levelId)) ?? null;
  }

  async upsert(record: LevelRecord): Promise<LevelRecord> {
    const key = InMemoryLevelRepository.key(record.gameId, record.levelId);
    const existing = this.records.get(key);
    if (existing && record.version <= existing.version) {
      throw new LevelVersionConflictError();
    }
    this.records.set(key, record);
    return record;
  }
}
