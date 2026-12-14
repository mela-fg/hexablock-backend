import type { LeaderboardEntry } from '../../src/application/models/leaderboard_entry.js';
import { leaderboardLimit, type IScoreRepository } from '../../src/application/ports/i_score_repository.js';
import type { GameId } from '../../src/domain/game_id.js';
import type { ScoreRecord } from '../../src/domain/score_record.js';

/**
 * In-memory fake score repository matching leaderboard ordering and cap rules:
 * score DESC, achievedAt ASC, id ASC, capped at leaderboardLimit.
 */
export class InMemoryScoreRepository implements IScoreRepository {
  private readonly records: ScoreRecord[] = [];

  constructor(private readonly usernames: ReadonlyMap<string, string> = new Map()) {}

  async save(record: ScoreRecord): Promise<ScoreRecord> {
    this.records.push(record);
    return record;
  }

  async query(gameId: GameId, levelId?: string): Promise<LeaderboardEntry[]> {
    return this.records
      .filter((record) => record.gameId === gameId && (levelId === undefined || record.levelId === levelId))
      .sort((left, right) => {
        if (right.score !== left.score) return right.score - left.score;
        const timeDiff = left.achievedAt.getTime() - right.achievedAt.getTime();
        if (timeDiff !== 0) return timeDiff;
        return left.id.localeCompare(right.id);
      })
      .slice(0, leaderboardLimit)
      .map((record) => {
        const username = this.usernames.get(record.userId);
        if (!username) throw new Error('Missing leaderboard username fixture');
        return { record, username };
      });
  }

  all(): readonly ScoreRecord[] {
    return [...this.records];
  }
}
