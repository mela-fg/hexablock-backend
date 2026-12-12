import { expect } from 'vitest';

import { UpsertProgressUseCase } from '../../src/application/use_cases/upsert_progress_use_case.js';
import { GameId } from '../../src/domain/game_id.js';
import type { ProgressRecord } from '../../src/domain/progress_record.js';
import { InMemoryProgressRepository } from '../doubles/in_memory_progress_repository.js';
import { ProgressMother } from '../mothers/progress_mother.js';

export class UpsertProgressUseCaseApiTest {
  private readonly repository = new InMemoryProgressRepository();
  private readonly useCase = new UpsertProgressUseCase(this.repository);
  private execution!: Promise<ProgressRecord>;

  async given_saved_progress(): Promise<void> {
    await this.repository.upsert(ProgressMother.record());
  }

  when_submitting_first_progress(): void {
    this.execution = this.useCase.execute(ProgressMother.record());
  }

  when_submitting_stale_progress(): void {
    this.execution = this.useCase.execute(ProgressMother.record({
      bestScore: 80,
      completedLevels: ['level-2', 'level-2'],
      starsByLevel: { 'level-1': 1, 'level-2': 2 },
      updatedAt: new Date('2026-12-09T12:00:00Z'),
    }));
  }

  when_submitting_progress_for_another_game(): void {
    this.execution = this.useCase.execute(ProgressMother.record({ gameId: GameId.hexaMerge, bestScore: 20 }));
  }

  when_submitting_two_updates_to_the_in_memory_repository(): void {
    const first = ProgressMother.record({
      bestScore: 200, completedLevels: ['level-2'], starsByLevel: { 'level-2': 3 },
      updatedAt: new Date('2026-12-11T12:00:00Z'),
    });
    const second = ProgressMother.record({
      bestScore: 150, completedLevels: ['level-3'], starsByLevel: { 'level-3': 2 },
    });
    // The in-memory repository combines each update synchronously before resolving.
    this.execution = Promise.all([this.useCase.execute(first), this.useCase.execute(second)])
      .then(([, result]) => result);
  }

  async then_should_store_initial_progress(): Promise<void> {
    await this.then_should_store(ProgressMother.record());
  }

  async then_should_keep_existing_achievements_and_add_new_ones(): Promise<void> {
    await this.then_should_store(ProgressMother.record({
      completedLevels: ['level-1', 'level-2'],
      starsByLevel: { 'level-1': 3, 'level-2': 2 },
    }));
  }

  async then_should_keep_games_separate(): Promise<void> {
    await this.then_should_store(ProgressMother.record({ gameId: GameId.hexaMerge, bestScore: 20 }));
    const original = ProgressMother.record();
    await expect(this.repository.findByUser(original.userId, original.gameId)).resolves.toEqual(original);
  }

  async then_should_store_combined_progress(): Promise<void> {
    await this.then_should_store(ProgressMother.record({
      bestScore: 200,
      completedLevels: ['level-1', 'level-2', 'level-3'],
      starsByLevel: { 'level-1': 3, 'level-2': 3, 'level-3': 2 },
      updatedAt: new Date('2026-12-11T12:00:00Z'),
    }));
  }

  private async then_should_store(expected: ProgressRecord): Promise<void> {
    await expect(this.execution).resolves.toEqual(expected);
    await expect(this.repository.findByUser(expected.userId, expected.gameId)).resolves.toEqual(expected);
  }
}
