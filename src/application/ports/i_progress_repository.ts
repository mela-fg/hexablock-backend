import type { GameId } from '../../domain/game_id.js';
import type { ProgressRecord } from '../../domain/progress_record.js';

export interface IProgressRepository {
  findByUser(userId: string, gameId: GameId): Promise<ProgressRecord | null>;

  /**
   * Insert a new record or atomically apply ProgressRecord.merge to the current
   * record for this user and game. Return the persisted result.
   */
  upsert(record: ProgressRecord): Promise<ProgressRecord>;
}
