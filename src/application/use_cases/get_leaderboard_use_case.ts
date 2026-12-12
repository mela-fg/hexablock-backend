import { isGameId } from '../../domain/game_id.js';
import { isScoreLevelId, type ScoreRecord } from '../../domain/score_record.js';
import type { IUseCase } from '../i_use_case.js';
import type { LeaderboardQuery } from '../models/leaderboard_query.js';
import type { IScoreRepository } from '../ports/i_score_repository.js';

export class GetLeaderboardUseCase implements IUseCase<LeaderboardQuery, ScoreRecord[]> {
  constructor(private readonly scores: IScoreRepository) {}

  async execute({ gameId, levelId }: LeaderboardQuery): Promise<ScoreRecord[]> {
    if (!isGameId(gameId)) throw new Error('Invalid game ID');
    if (levelId !== undefined && !isScoreLevelId(levelId)) throw new Error('Invalid level ID');

    return this.scores.query(gameId, levelId);
  }
}
