import { it } from 'vitest';

import { LevelControllerApiTest } from '../api/level_controller_api_test.js';

it('should_list_only_target_game_when_variants_share_a_level_id', async () => {
  // Given
  const api = new LevelControllerApiTest();
  await api.given_levels_for_two_variants();

  // When
  await api.when_listing();

  // Then
  api.then_should_list_only_target_game();
});

it('should_return_empty_list_when_game_has_no_levels', async () => {
  // Given
  const api = new LevelControllerApiTest();
  await api.given_levels_for_two_variants();

  // When
  await api.when_listing('hexa-merge');

  // Then
  api.then_should_list_no_levels();
});

it('should_return_matching_level_when_id_exists_in_multiple_variants', async () => {
  // Given
  const api = new LevelControllerApiTest();
  await api.given_levels_for_two_variants();

  // When
  await api.when_reading('hexa-sort');

  // Then
  api.then_should_return_requested_level();
});

it('should_return_not_found_when_id_exists_only_in_other_variants', async () => {
  // Given
  const api = new LevelControllerApiTest();
  await api.given_levels_for_two_variants();

  // When
  await api.when_reading('hexa-lines');

  // Then
  api.then_should_reject(404, 'Level not found');
});

it('should_reject_listing_when_game_id_is_invalid', async () => {
  // Given
  const api = new LevelControllerApiTest();

  // When
  await api.when_listing('unknown');

  // Then
  api.then_should_reject(400, 'Invalid level query');
});

it.each([
  ['game_id_is_invalid', 'unknown', undefined],
  ['level_id_is_blank', 'hexa-fit', ' '],
] as const)('should_reject_lookup_when_%s', async (_condition, gameId, levelId) => {
  // Given
  const api = new LevelControllerApiTest();

  // When
  await api.when_reading(gameId, levelId);

  // Then
  api.then_should_reject(400, 'Invalid level query');
});

it.each(['post', 'put'] as const)('should_hide_%s_when_player_has_a_valid_jwt', async (method) => {
  // Given
  const api = new LevelControllerApiTest();

  // When
  await api.when_requesting_write_with_player_jwt(method);

  // Then
  await api.then_should_not_expose_write();
});
