import type { ProgressRecord } from '../../domain/progress_record.js';
import type { IUseCase } from '../i_use_case.js';
import type { IProgressRepository } from '../ports/i_progress_repository.js';

export class UpsertProgressUseCase implements IUseCase<ProgressRecord, ProgressRecord> {
  constructor(private readonly progress: IProgressRepository) {}

  execute(record: ProgressRecord): Promise<ProgressRecord> {
    return this.progress.upsert(record);
  }
}
