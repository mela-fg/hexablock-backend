import { expect } from 'vitest';

import type { ProgressQuery } from '../../src/application/models/progress_query.js';
import { GetProgressUseCase } from '../../src/application/use_cases/get_progress_use_case.js';
import { GameId } from '../../src/domain/game_id.js';
import type { ProgressRecord } from '../../src/domain/progress_record.js';
import { InMemoryProgressRepository } from '../doubles/in_memory_progress_repository.js';
import { ProgressMother } from '../mothers/progress_mother.js';

export class GetProgressUseCaseApiTest {
  private readonly repository = new InMemoryProgressRepository();
  private readonly useCase = new GetProgressUseCase(this.repository);
  private execution!: Promise<ProgressRecord | null>;

  async given_records_for_multiple_users_and_games(): Promise<void> {
    await this.repository.upsert(ProgressMother.record());
    await this.repository.upsert(ProgressMother.record({ userId: 'user-002', bestScore: 200 }));
    await this.repository.upsert(ProgressMother.record({ gameId: GameId.hexaFit, bestScore: 300 }));
  }

  when_executing(overrides?: Partial<ProgressQuery>): void {
    this.execution = this.useCase.execute(ProgressMother.query(overrides));
  }

  async then_should_return_progress(): Promise<void> {
    await expect(this.execution).resolves.toEqual(ProgressMother.record());
  }

  async then_should_return_no_progress(): Promise<void> {
    await expect(this.execution).resolves.toBeNull();
  }

  async then_should_reject_query(message: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(message);
  }
}
