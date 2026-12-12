import type { Request, Response } from 'express';
import { z } from 'zod';

import { ValidationError } from '../../application/auth_errors.js';
import type { IUseCase } from '../../application/i_use_case.js';
import type { LevelQuery } from '../../application/models/level_query.js';
import { GameId } from '../../domain/game_id.js';
import { isLevelId, type LevelRecord } from '../../domain/level_record.js';

const querySchema = z.object({ gameId: z.enum(GameId) });
const paramsSchema = z.object({ id: z.string().refine(isLevelId) });

export class LevelController {
  constructor(
    private readonly list: IUseCase<GameId, LevelRecord[]>,
    private readonly get: IUseCase<LevelQuery, LevelRecord | null>,
  ) {}

  listLevels = async (request: Request, response: Response): Promise<void> => {
    const query = querySchema.safeParse(request.query);
    if (!query.success) throw new ValidationError('Invalid level query');

    const levels = await this.list.execute(query.data.gameId);
    response.status(200).json({ success: true, data: levels, message: 'Levels retrieved' });
  };

  getLevel = async (request: Request, response: Response): Promise<void> => {
    const query = querySchema.safeParse(request.query);
    const params = paramsSchema.safeParse(request.params);
    if (!query.success || !params.success) throw new ValidationError('Invalid level query');

    const level = await this.get.execute({ gameId: query.data.gameId, levelId: params.data.id });
    if (!level) {
      response.status(404).json({ success: false, data: null, message: 'Level not found' });
      return;
    }
    response.status(200).json({ success: true, data: level, message: 'Level retrieved' });
  };
}
