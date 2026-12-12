import { expect, vi } from 'vitest';

import type { LeaderboardQuery } from '../../src/application/models/leaderboard_query.js';
import type { IScoreRepository } from '../../src/application/ports/i_score_repository.js';
import { GetLeaderboardUseCase } from '../../src/application/use_cases/get_leaderboard_use_case.js';
import type { ScoreRecord } from '../../src/domain/score_record.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class GetLeaderboardUseCaseApiTest {
  private readonly query = vi.fn<IScoreRepository['query']>();
  private readonly useCase = new GetLeaderboardUseCase({ query: this.query, save: vi.fn() });
  private input!: LeaderboardQuery;
  private records!: ScoreRecord[];
  private result!: ScoreRecord[];

  given_ranked_scores(levelId?: string): void {
    this.input = ScoreMother.query({ levelId });
    this.records = [ScoreMother.record({ levelId })];
    this.query.mockResolvedValue(this.records);
  }

  async when_querying(): Promise<void> {
    this.result = await this.useCase.execute(this.input);
  }

  then_should_return_scores_for_requested_scope(): void {
    expect(this.query).toHaveBeenCalledExactlyOnceWith(this.input.gameId, this.input.levelId);
    expect(this.result).toBe(this.records);
  }
}
