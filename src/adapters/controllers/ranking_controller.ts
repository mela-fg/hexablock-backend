import type { LeaderboardEntry } from '../../application/models/leaderboard_entry.js';
import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { z } from 'zod';

import { ValidationError } from '../../application/auth_errors.js';
import type { IUseCase } from '../../application/i_use_case.js';
import type { LeaderboardQuery } from '../../application/models/leaderboard_query.js';
import { GameId } from '../../domain/game_id.js';
import { ScoreRecord, isScoreLevelId } from '../../domain/score_record.js';

const querySchema = z.object({
  gameId: z.enum(GameId),
  levelId: z.string().refine(isScoreLevelId).optional(),
});
const submitSchema = querySchema.extend({ score: z.int().nonnegative() });

function toScoreData({ id, userId, gameId, levelId, score, achievedAt }: ScoreRecord) {
  return { id, userId, gameId, levelId: levelId ?? null, score, achievedAt };
}

export class RankingController {
  constructor(
    private readonly submit: IUseCase<ScoreRecord, ScoreRecord>,
    private readonly leaderboard: IUseCase<LeaderboardQuery, LeaderboardEntry[]>,
  ) {}

  submitScore = async (request: Request, response: Response): Promise<void> => {
    const body = submitSchema.safeParse(request.body);
    if (!body.success) throw new ValidationError('Invalid score data');

    const saved = await this.submit.execute(new ScoreRecord({
      ...body.data,
      id: randomUUID(),
      userId: response.locals.userId,
      achievedAt: new Date(),
    }));
    response.status(201).json({ success: true, data: toScoreData(saved), message: 'Score submitted' });
  };

  getLeaderboard = async (request: Request, response: Response): Promise<void> => {
    const query = querySchema.safeParse(request.query);
    if (!query.success) throw new ValidationError('Invalid leaderboard query');

    const scores = await this.leaderboard.execute(query.data);
    response.status(200).json({ success: true, data: scores.map(({ record, username }) => ({ ...toScoreData(record), username })), message: 'Leaderboard retrieved' });
  };
}
