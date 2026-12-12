import { isGameId } from '../../domain/game_id.js';
import { isLevelId, type LevelRecord } from '../../domain/level_record.js';
import { ValidationError } from '../auth_errors.js';
import type { IUseCase } from '../i_use_case.js';
import type { LevelQuery } from '../models/level_query.js';
import type { ILevelRepository } from '../ports/i_level_repository.js';

export class GetLevelUseCase implements IUseCase<LevelQuery, LevelRecord | null> {
  constructor(private readonly levels: ILevelRepository) {}

  async execute({ gameId, levelId }: LevelQuery): Promise<LevelRecord | null> {
    if (!isGameId(gameId)) throw new ValidationError('Invalid game ID');
    if (!isLevelId(levelId)) throw new ValidationError('Invalid level ID');

    return this.levels.get(gameId, levelId);
  }
}
