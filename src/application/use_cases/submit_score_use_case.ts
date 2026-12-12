import type { ScoreRecord } from '../../domain/score_record.js';
import type { IUseCase } from '../i_use_case.js';
import type { IScoreRepository } from '../ports/i_score_repository.js';

export class SubmitScoreUseCase implements IUseCase<ScoreRecord, ScoreRecord> {
  constructor(private readonly scores: IScoreRepository) {}

  execute(record: ScoreRecord): Promise<ScoreRecord> {
    return this.scores.save(record);
  }
}
