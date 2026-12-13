import { describe, it } from 'vitest';

import { ProgressHttpApiTest } from '../api/progress_http_api_test.js';
import { ProgressMother } from '../mothers/progress_mother.js';

describe('ProgressHttp', () => {
  it('should_return_null_when_progress_is_missing', async () => {
    // Given
    const api = new ProgressHttpApiTest();

    // When
    await api.when_querying_progress();

    // Then
    api.then_should_find_no_progress();
  });

  it('should_save_only_for_the_verified_user_when_body_contains_another_user_id', async () => {
    // Given
    const api = new ProgressHttpApiTest();

    // When
    await api.when_saving_progress();

    // Then
    await api.then_should_store_only_for_verified_user();
  });

  it('should_preserve_achievements_when_submitted_progress_is_lower', async () => {
    // Given
    const api = new ProgressHttpApiTest();
    await api.given_saved_progress();

    // When
    await api.when_saving_progress(ProgressMother.httpBody({
      bestScore: 80, completedLevels: ['level-2'], starsByLevel: { 'level-1': 1, 'level-2': 2 },
    }));

    // Then
    api.then_should_merge_progress();
  });

  it('should_return_null_when_another_user_owns_progress', async () => {
    // Given
    const api = new ProgressHttpApiTest();
    await api.given_saved_progress();

    // When
    await api.when_querying_progress(undefined, 'user-002');

    // Then
    api.then_should_find_no_progress();
  });

  it.each([
    ['get', 'missing', 'Bearer token required'],
    ['get', 'invalid', 'Invalid or expired token'],
    ['put', 'missing', 'Bearer token required'],
    ['put', 'invalid', 'Invalid or expired token'],
  ] as const)('should_reject_%s_when_jwt_is_%s', async (method, credential, message) => {
    // Given
    const api = new ProgressHttpApiTest();

    // When
    await api.when_requesting_without_valid_jwt(method, credential);

    // Then
    api.then_should_reject(401, message);
  });

  it('should_reject_query_when_game_id_is_invalid', async () => {
    // Given
    const api = new ProgressHttpApiTest();

    // When
    await api.when_querying_progress('unknown');

    // Then
    api.then_should_reject(400, 'Invalid progress query');
  });

  it.each([
    ['game_id_is_invalid', { gameId: 'unknown' }],
    ['score_is_negative', { bestScore: -1 }],
    ['level_id_is_blank', { completedLevels: [' '] }],
    ['stars_are_negative', { starsByLevel: { 'level-1': -1 } }],
  ] as const)('should_reject_update_when_%s', async (_condition, overrides) => {
    // Given
    const api = new ProgressHttpApiTest();

    // When
    await api.when_saving_progress(ProgressMother.httpBody(overrides));

    // Then
    api.then_should_reject(400, 'Invalid progress data');
  });
});
