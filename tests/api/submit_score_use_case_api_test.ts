import { expect } from 'vitest';

import { SubmitScoreUseCase } from '../../src/application/use_cases/submit_score_use_case.js';
import type { ScoreRecord } from '../../src/domain/score_record.js';
import { InMemoryScoreRepository } from '../doubles/in_memory_score_repository.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class SubmitScoreUseCaseApiTest {
  private readonly repository = new InMemoryScoreRepository();
  private readonly useCase = new SubmitScoreUseCase(this.repository);
  private input!: ScoreRecord;
  private result!: ScoreRecord;

  given_score(): void {
    this.input = ScoreMother.record();
  }

  async when_submitting(): Promise<void> {
    this.result = await this.useCase.execute(this.input);
  }

  async then_should_persist_and_return_score(): Promise<void> {
    expect(this.result).toEqual(this.input);
    await expect(this.repository.query(this.input.gameId)).resolves.toEqual([this.input]);
  }
}
