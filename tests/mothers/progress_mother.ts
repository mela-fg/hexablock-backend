import type { ProgressQuery } from '../../src/application/models/progress_query.js';
import { GameId } from '../../src/domain/game_id.js';
import { ProgressRecord, type ProgressRecordData } from '../../src/domain/progress_record.js';

type ProgressHttpBody = Pick<ProgressRecordData, 'bestScore' | 'completedLevels' | 'starsByLevel'>
  & { gameId: string };

export const ProgressMother = {
  query(overrides: Partial<ProgressQuery> = {}): ProgressQuery {
    return { userId: 'user-001', gameId: GameId.hexaLines, ...overrides };
  },

  data(overrides: Partial<ProgressRecordData> = {}): ProgressRecordData {
    return {
      ...ProgressMother.query(),
      bestScore: 100,
      completedLevels: ['level-1'],
      starsByLevel: { 'level-1': 3, 'level-2': 1 },
      updatedAt: new Date('2026-12-10T12:00:00Z'),
      ...overrides,
    };
  },

  httpBody(overrides: Partial<ProgressHttpBody> = {}): ProgressHttpBody {
    const { gameId, bestScore, completedLevels, starsByLevel } = ProgressMother.data();
    return { gameId, bestScore, completedLevels, starsByLevel, ...overrides };
  },

  invalidUpdateDate(): Partial<ProgressRecordData> {
    return { updatedAt: new Date(NaN) };
  },

  record(overrides: Partial<ProgressRecordData> = {}): ProgressRecord {
    return new ProgressRecord(ProgressMother.data(overrides));
  },
};
