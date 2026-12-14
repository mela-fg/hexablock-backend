import type { ScoreRecord } from '../../domain/score_record.js';

export interface LeaderboardEntry {
  readonly record: ScoreRecord;
  readonly username: string;
}
