import { expect, vi } from 'vitest';

import type { IScoreRepository } from '../../src/application/ports/i_score_repository.js';
import { SubmitScoreUseCase } from '../../src/application/use_cases/submit_score_use_case.js';
import type { ScoreRecord } from '../../src/domain/score_record.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class SubmitScoreUseCaseApiTest {
  private readonly save = vi.fn(async (record: ScoreRecord) => record);
  private readonly repository: IScoreRepository = { save: this.save, query: vi.fn() };
  private readonly useCase = new SubmitScoreUseCase(this.repository);
  private input!: ScoreRecord;
  private result!: ScoreRecord;

  given_score(): void {
    this.input = ScoreMother.record();
  }

  async when_submitting(): Promise<void> {
    this.result = await this.useCase.execute(this.input);
  }

  then_should_persist_and_return_score(): void {
    expect(this.save).toHaveBeenCalledExactlyOnceWith(this.input);
    expect(this.result).toBe(this.input);
  }
}
