import { expect } from 'vitest';

import type { LeaderboardQuery } from '../../src/application/models/leaderboard_query.js';
import { GetLeaderboardUseCase } from '../../src/application/use_cases/get_leaderboard_use_case.js';
import { GameId } from '../../src/domain/game_id.js';
import type { LeaderboardEntry } from '../../src/application/models/leaderboard_entry.js';
import { InMemoryScoreRepository } from '../doubles/in_memory_score_repository.js';
import { ScoreMother } from '../mothers/score_mother.js';

export class GetLeaderboardUseCaseApiTest {
  private readonly repository = new InMemoryScoreRepository(new Map([[ScoreMother.playerId, ScoreMother.username]]));
  private readonly useCase = new GetLeaderboardUseCase(this.repository);
  private input!: LeaderboardQuery;
  private expectedRecords!: LeaderboardEntry[];
  private execution!: Promise<LeaderboardEntry[]>;

  async given_ranked_scores(levelId?: string): Promise<void> {
    this.input = ScoreMother.query({ levelId });
    const levelOneTop = ScoreMother.record({
      id: 'score-002',
      levelId: 'level-1',
      score: 250,
      achievedAt: new Date('2026-12-12T10:00:00Z'),
    });
    const levelFree = ScoreMother.record({
      id: 'score-001',
      levelId: undefined,
      score: 180,
      achievedAt: new Date('2026-12-12T11:00:00Z'),
    });
    const levelTwo = ScoreMother.record({
      id: 'score-003',
      levelId: 'level-2',
      score: 120,
      achievedAt: new Date('2026-12-12T12:00:00Z'),
    });
    const otherGame = ScoreMother.record({
      id: 'score-004',
      gameId: GameId.hexaFit,
      levelId: 'level-1',
      score: 999,
    });

    for (const record of [levelTwo, otherGame, levelFree, levelOneTop]) {
      await this.repository.save(record);
    }

    const records = levelId === undefined ? [levelOneTop, levelFree, levelTwo] : [levelOneTop];
    this.expectedRecords = records.map((record) => ({ record, username: ScoreMother.username }));
  }

  when_querying(overrides?: Partial<LeaderboardQuery>): void {
    const query = overrides ? ScoreMother.query(overrides) : this.input;
    this.execution = this.useCase.execute(query);
  }

  async then_should_return_scores_for_requested_scope(): Promise<void> {
    await expect(this.execution).resolves.toEqual(this.expectedRecords);
  }

  async then_should_reject_query(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
  }
}
