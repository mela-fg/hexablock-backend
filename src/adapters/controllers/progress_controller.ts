import type { Request, Response } from 'express';
import { z } from 'zod';

import { ValidationError } from '../../application/auth_errors.js';
import type { IUseCase } from '../../application/i_use_case.js';
import type { ProgressQuery } from '../../application/models/progress_query.js';
import { GameId } from '../../domain/game_id.js';
import { ProgressRecord, type ProgressRecordData } from '../../domain/progress_record.js';

const querySchema = z.object({ gameId: z.enum(GameId) });
const levelIdSchema = z.string().refine((id) => id.trim().length > 0);
const countSchema = z.int().nonnegative();
const updateSchema = querySchema.extend({
  bestScore: countSchema,
  completedLevels: z.array(levelIdSchema),
  starsByLevel: z.record(levelIdSchema, countSchema),
});

function progressData(record: ProgressRecord): ProgressRecordData {
  const { userId, gameId, bestScore, completedLevels, starsByLevel, updatedAt } = record;
  return { userId, gameId, bestScore, completedLevels, starsByLevel, updatedAt };
}

export class ProgressController {
  constructor(
    private readonly get: IUseCase<ProgressQuery, ProgressRecord | null>,
    private readonly upsert: IUseCase<ProgressRecord, ProgressRecord>,
  ) {}

  getProgress = async (request: Request, response: Response): Promise<void> => {
    const query = querySchema.safeParse(request.query);
    if (!query.success) throw new ValidationError('Invalid progress query');

    const record = await this.get.execute({
      userId: response.locals.userId,
      gameId: query.data.gameId,
    });
    response.status(200).json({
      success: true,
      data: record ? progressData(record) : null,
      message: record ? 'Progress found' : 'No progress found',
    });
  };

  upsertProgress = async (request: Request, response: Response): Promise<void> => {
    const body = updateSchema.safeParse(request.body);
    if (!body.success) throw new ValidationError('Invalid progress data');

    const record = await this.upsert.execute(new ProgressRecord({
      ...body.data,
      userId: response.locals.userId,
      updatedAt: new Date(),
    }));
    response.status(200).json({ success: true, data: progressData(record), message: 'Progress saved' });
  };
}
