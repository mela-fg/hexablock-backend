import { describe, it } from 'vitest';

import { UpsertProgressUseCaseApiTest } from '../api/upsert_progress_use_case_api_test.js';

describe('UpsertProgressUseCase', () => {
  it('should_insert_progress_when_no_record_exists', async () => {
    // Given
    const api = new UpsertProgressUseCaseApiTest();

    // When
    api.when_submitting_first_progress();

    // Then
    await api.then_should_store_initial_progress();
  });

  it('should_keep_achievements_and_add_improvements_when_progress_is_stale', async () => {
    // Given
    const api = new UpsertProgressUseCaseApiTest();
    await api.given_saved_progress();

    // When
    api.when_submitting_stale_progress();

    // Then
    await api.then_should_keep_existing_achievements_and_add_new_ones();
  });

  it('should_keep_progress_separate_when_the_same_player_updates_another_game', async () => {
    // Given
    const api = new UpsertProgressUseCaseApiTest();
    await api.given_saved_progress();

    // When
    api.when_submitting_progress_for_another_game();

    // Then
    await api.then_should_keep_games_separate();
  });

  it('should_store_both_updates_when_submitted_to_the_in_memory_repository', async () => {
    // Given
    const api = new UpsertProgressUseCaseApiTest();
    await api.given_saved_progress();

    // When
    api.when_submitting_two_updates_to_the_in_memory_repository();

    // Then
    await api.then_should_store_combined_progress();
  });
});
