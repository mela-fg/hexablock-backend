import { isGameId, type GameId } from '../../domain/game_id.js';
import type { LevelRecord } from '../../domain/level_record.js';
import { ValidationError } from '../auth_errors.js';
import type { IUseCase } from '../i_use_case.js';
import type { ILevelRepository } from '../ports/i_level_repository.js';

export class ListLevelsUseCase implements IUseCase<GameId, LevelRecord[]> {
  constructor(private readonly levels: ILevelRepository) {}

  async execute(gameId: GameId): Promise<LevelRecord[]> {
    if (!isGameId(gameId)) throw new ValidationError('Invalid game ID');

    return this.levels.listByGame(gameId);
  }
}
