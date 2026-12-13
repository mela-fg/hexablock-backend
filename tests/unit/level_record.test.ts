import { it } from 'vitest';

import { LevelRecordApiTest } from '../api/level_record_api_test.js';

it('should_preserve_definition_when_input_contains_nested_json', () => {
  // Given
  const api = new LevelRecordApiTest();
  api.given_nested_json();

  // When
  api.when_constructing_level();

  // Then
  api.then_should_preserve_json();
});

it.each([
  ['game_id_is_unknown', 'Invalid game ID'],
  ['level_id_is_blank', 'Invalid level ID'],
  ['version_is_zero', 'Level version must be a positive integer'],
  ['version_is_fractional', 'Level version must be a positive integer'],
  ['definition_is_an_array', 'Definition must be a JSON object'],
  ['definition_contains_non_finite_number', 'Definition must be a JSON object'],
  ['definition_contains_undefined', 'Definition must be a JSON object'],
  ['definition_contains_cycle', 'Definition must be a JSON object'],
  ['definition_contains_unsupported_text', 'Definition must be a JSON object'],
])('should_reject_level_when_%s', (condition, message) => {
  // Given
  const api = new LevelRecordApiTest();
  api.given_invalid_level(condition);

  // When
  api.when_constructing_level();

  // Then
  api.then_should_reject_level(message);
});
