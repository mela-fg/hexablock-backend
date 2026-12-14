import type { LeaderboardEntry } from '../models/leaderboard_entry.js';
import type { GameId } from '../../domain/game_id.js';
import type { ScoreRecord } from '../../domain/score_record.js';

export const leaderboardLimit = 100;

export interface IScoreRepository {
  save(record: ScoreRecord): Promise<ScoreRecord>;

  /**
   * Returns up to leaderboardLimit entries for the game and optional level.
   * Orders by score descending, achievement time ascending, then ID ascending.
   */
  query(gameId: GameId, levelId?: string): Promise<LeaderboardEntry[]>;
}
