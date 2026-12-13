import { describe, it } from 'vitest';

import { GameId } from '../../src/domain/game_id.js';
import { GetLeaderboardUseCaseApiTest } from '../api/get_leaderboard_use_case_api_test.js';

describe('GetLeaderboardUseCase', () => {
  it.each([
    ['only_game_is_requested', undefined],
    ['game_and_level_are_requested', 'level-1'],
  ] as const)('should_return_scores_for_scope_when_%s', async (_condition, levelId) => {
    // Given
    const api = new GetLeaderboardUseCaseApiTest();
    await api.given_ranked_scores(levelId);

    // When
    api.when_querying();

    // Then
    await api.then_should_return_scores_for_requested_scope();
  });

  it.each([
    ['game_id_is_unknown', { gameId: 'unknown' as GameId }, 'Invalid game ID'],
    ['level_id_is_blank', { levelId: ' ' }, 'Invalid level ID'],
  ] as const)('should_reject_query_when_%s', async (_condition, overrides, message) => {
    // Given
    const api = new GetLeaderboardUseCaseApiTest();

    // When
    api.when_querying(overrides);

    // Then
    await api.then_should_reject_query(message);
  });
});
