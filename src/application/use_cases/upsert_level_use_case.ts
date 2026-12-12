import type { LevelRecord } from '../../domain/level_record.js';
import type { IUseCase } from '../i_use_case.js';
import type { ILevelRepository } from '../ports/i_level_repository.js';

export class UpsertLevelUseCase implements IUseCase<LevelRecord, LevelRecord> {
  constructor(private readonly levels: ILevelRepository) {}

  execute(record: LevelRecord): Promise<LevelRecord> {
    return this.levels.upsert(record);
  }
}
