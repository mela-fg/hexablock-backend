import { isGameId } from '../../domain/game_id.js';
import type { ProgressRecord } from '../../domain/progress_record.js';
import { ValidationError } from '../auth_errors.js';
import type { IUseCase } from '../i_use_case.js';
import type { ProgressQuery } from '../models/progress_query.js';
import type { IProgressRepository } from '../ports/i_progress_repository.js';

export class GetProgressUseCase implements IUseCase<ProgressQuery, ProgressRecord | null> {
  constructor(private readonly progress: IProgressRepository) {}

  async execute({ userId, gameId }: ProgressQuery): Promise<ProgressRecord | null> {
    if (!userId.trim()) throw new ValidationError('User ID is required');
    if (!isGameId(gameId)) throw new ValidationError('Invalid game ID');

    return this.progress.findByUser(userId, gameId);
  }
}
