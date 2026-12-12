import type { IProgressRepository } from '../../src/application/ports/i_progress_repository.js';
import type { GameId } from '../../src/domain/game_id.js';
import type { ProgressRecord } from '../../src/domain/progress_record.js';

export class InMemoryProgressRepository implements IProgressRepository {
  private readonly records = new Map<string, ProgressRecord>();

  async findByUser(userId: string, gameId: GameId): Promise<ProgressRecord | null> {
    return this.records.get(JSON.stringify([userId, gameId])) ?? null;
  }

  async upsert(record: ProgressRecord): Promise<ProgressRecord> {
    const key = JSON.stringify([record.userId, record.gameId]);
    const saved = this.records.get(key)?.merge(record) ?? record;
    this.records.set(key, saved);
    return saved;
  }
}
