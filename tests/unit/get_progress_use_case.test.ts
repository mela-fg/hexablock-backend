import { describe, it } from 'vitest';

import { GameId } from '../../src/domain/game_id.js';
import { GetProgressUseCaseApiTest } from '../api/get_progress_use_case_api_test.js';

describe('GetProgressUseCase', () => {
  it('should_return_matching_progress_when_other_users_and_games_have_records', async () => {
    // Given
    const api = new GetProgressUseCaseApiTest();
    await api.given_records_for_multiple_users_and_games();

    // When
    api.when_executing();

    // Then
    await api.then_should_return_progress();
  });

  it.each([
    ['user', { userId: 'user-003' }],
    ['game', { gameId: GameId.hexaSort }],
  ] as const)('should_return_null_when_the_%s_has_no_matching_progress', async (_scope, query) => {
    // Given
    const api = new GetProgressUseCaseApiTest();
    await api.given_records_for_multiple_users_and_games();

    // When
    api.when_executing(query);

    // Then
    await api.then_should_return_no_progress();
  });

  it.each([
    ['user_id_is_blank', { userId: ' ' }, 'User ID is required'],
    ['game_id_is_unknown', { gameId: 'unknown' as GameId }, 'Invalid game ID'],
  ] as const)('should_reject_query_when_%s', async (_condition, query, message) => {
    // Given
    const api = new GetProgressUseCaseApiTest();

    // When
    api.when_executing(query);

    // Then
    await api.then_should_reject_query(message);
  });
});
