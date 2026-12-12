import type { LevelQuery } from '../../src/application/models/level_query.js';
import { GameId } from '../../src/domain/game_id.js';
import { LevelRecord } from '../../src/domain/level_record.js';

type LevelInput = ConstructorParameters<typeof LevelRecord>[0];

export const LevelMother = {
  query(overrides: Partial<LevelQuery> = {}): LevelQuery {
    return { gameId: GameId.hexaFit, levelId: 'fixture-level', ...overrides };
  },

  input(overrides: Partial<LevelInput> = {}): LevelInput {
    return {
      ...LevelMother.query(),
      version: 1,
      definition: { fixture: [true, null, { label: 'test only', number: 1.5 }] },
      ...overrides,
    };
  },

  record(overrides: Partial<LevelInput> = {}): LevelRecord {
    return new LevelRecord(LevelMother.input(overrides));
  },

  invalid(condition: string): LevelInput {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const overrides: Record<string, Partial<LevelInput>> = {
      game_id_is_unknown: { gameId: 'unknown' as GameId },
      level_id_is_blank: { levelId: ' ' },
      version_is_zero: { version: 0 },
      version_is_fractional: { version: 1.5 },
      definition_is_an_array: { definition: [] },
      definition_contains_non_finite_number: { definition: { value: Infinity } },
      definition_contains_undefined: { definition: { value: undefined } },
      definition_contains_cycle: { definition: cyclic },
      definition_contains_unsupported_text: { definition: { value: '\0' } },
    };
    return LevelMother.input(overrides[condition]);
  },
};
