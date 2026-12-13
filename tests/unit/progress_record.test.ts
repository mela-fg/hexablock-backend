import { describe, it } from 'vitest';

import { GameId } from '../../src/domain/game_id.js';
import type { ProgressRecordData } from '../../src/domain/progress_record.js';
import { ProgressRecordApiTest } from '../api/progress_record_api_test.js';
import { ProgressMother } from '../mothers/progress_mother.js';

describe('ProgressRecord', () => {
  it.each([
    ['hexa_lines', 'hexa-lines'],
    ['hexa_fit', 'hexa-fit'],
    ['hexa_sort', 'hexa-sort'],
    ['hexa_merge', 'hexa-merge'],
  ] as const)(
    'should_accept_progress_when_game_id_is_%s', (_condition, gameId) => {
      // Given
      const api = new ProgressRecordApiTest();
      api.given_progress({ gameId, bestScore: 0, starsByLevel: { 'level-1': 0 } });

      // When
      api.when_constructing();

      // Then
      api.then_should_accept_progress();
    },
  );

  const invalidProgress: [string, Partial<ProgressRecordData>, string][] = [
    ['user_id_is_blank', { userId: ' ' }, 'User ID is required'],
    ['game_id_is_unknown', { gameId: 'unknown' as GameId }, 'Invalid game ID'],
    ['completed_level_id_is_blank', { completedLevels: [' '] }, 'Level ID is required'],
    ['starred_level_id_is_blank', { starsByLevel: { ' ': 1 } }, 'Level ID is required'],
    ['score_is_negative', { bestScore: -1 }, 'Best score must be a non-negative integer'],
    ['score_is_fractional', { bestScore: 0.5 }, 'Best score must be a non-negative integer'],
    ['stars_are_negative', { starsByLevel: { 'level-1': -1 } }, 'Stars must be a non-negative integer'],
    ['stars_are_fractional', { starsByLevel: { 'level-1': 0.5 } }, 'Stars must be a non-negative integer'],
    ['update_date_is_invalid', ProgressMother.invalidUpdateDate(), 'Invalid progress update date'],
  ];

  it.each(invalidProgress)('should_reject_progress_when_%s', (_condition, overrides, message) => {
    // Given
    const api = new ProgressRecordApiTest();
    api.given_progress(overrides);

    // When
    api.when_constructing();

    // Then
    api.then_should_reject_progress(message);
  });
});
