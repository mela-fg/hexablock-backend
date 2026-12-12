import { it } from 'vitest';

import { GetLeaderboardUseCaseApiTest } from './api/get_leaderboard_use_case_api_test.js';

it.each([
  ['only_game_is_requested', undefined],
  ['game_and_level_are_requested', 'level-1'],
] as const)('should_return_scores_for_scope_when_%s', async (_condition, levelId) => {
  // Given
  const api = new GetLeaderboardUseCaseApiTest();
  api.given_ranked_scores(levelId);

  // When
  await api.when_querying();

  // Then
  api.then_should_return_scores_for_requested_scope();
});
