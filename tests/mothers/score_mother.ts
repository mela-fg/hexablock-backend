import { randomUUID } from 'node:crypto';

import type { LeaderboardQuery } from '../../src/application/models/leaderboard_query.js';
import { GameId } from '../../src/domain/game_id.js';
import { ScoreRecord, type ScoreRecordData } from '../../src/domain/score_record.js';

export const ScoreMother = {
  username: 'neon_player',
  playerId: 'user-001',

  query(overrides: Partial<LeaderboardQuery> = {}): LeaderboardQuery {
    return { gameId: GameId.hexaLines, ...overrides };
  },

  record(overrides: Partial<ScoreRecordData> = {}): ScoreRecord {
    return new ScoreRecord({
      ...ScoreMother.query(),
      id: 'score-001',
      userId: ScoreMother.playerId,
      score: 100,
      achievedAt: new Date('2026-12-12T12:00:00Z'),
      ...overrides,
    });
  },

  body(overrides: Partial<{ gameId: string; levelId: string; score: number }> = {}) {
    return { ...ScoreMother.query(), score: 100, ...overrides };
  },

  forgedMetadata() {
    return { id: 'client-id', userId: 'another-player', achievedAt: '2000-01-01T00:00:00Z' };
  },

  rankedCandidates(userId: string, levelId: string) {
    const first = ScoreMother.record({
      id: randomUUID(), userId, levelId, score: 3_000_000_000,
      achievedAt: new Date('2026-12-12T11:00:00Z'),
    });
    const tiedIds = [randomUUID(), randomUUID()].sort();
    const tied = tiedIds.map((id) => ScoreMother.record({ id, userId, levelId, score: first.score }));
    const lower = Array.from({ length: 100 }, () => ScoreMother.record({
      id: randomUUID(), userId, levelId, score: 1,
    }));
    const otherGame = ScoreMother.record({
      id: randomUUID(), userId, levelId, gameId: GameId.hexaFit, score: first.score + 1,
    });
    const otherLevel = ScoreMother.record({
      id: randomUUID(), userId, levelId: randomUUID(), score: first.score + 1,
    });
    return {
      expectedFirstIds: [first.id, ...tiedIds],
      rows: [otherGame, otherLevel, ...lower, tied[1], tied[0], first],
    };
  },
};
