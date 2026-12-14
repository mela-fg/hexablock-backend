import { describe, it } from 'vitest';

import { RankingControllerApiTest } from '../api/ranking_controller_api_test.js';
import { ScoreMother } from '../mothers/score_mother.js';

describe('RankingController', () => {
  it.each([
    ['hexa_lines', 'hexa-lines'],
    ['hexa_fit', 'hexa-fit'],
    ['hexa_sort', 'hexa-sort'],
    ['hexa_merge', 'hexa-merge'],
  ])('should_save_verified_player_score_when_submitted_for_%s', async (_name, gameId) => {
    // Given
    const api = new RankingControllerApiTest();
    api.given_authentication('valid');

    // When
    await api.when_submitting(ScoreMother.body({ gameId }));

    // Then
    await api.then_should_save_score_with_server_metadata();
  });

  it.each([
    ['missing', 'Bearer token required'],
    ['invalid', 'Invalid or expired token'],
  ] as const)('should_reject_submission_when_jwt_is_%s', async (credential, message) => {
    // Given
    const api = new RankingControllerApiTest();
    api.given_authentication(credential);

    // When
    await api.when_submitting();

    // Then
    api.then_should_reject(401, message);
  });

  it.each([
    ['game_id_is_invalid', { gameId: 'unknown' }],
    ['score_is_negative', { score: -1 }],
    ['score_is_fractional', { score: 1.5 }],
    ['score_exceeds_safe_integer', { score: 9007199254740992 }],
    ['level_id_is_blank', { levelId: ' ' }],
  ] as const)('should_reject_submission_when_%s', async (_condition, overrides) => {
    // Given
    const api = new RankingControllerApiTest();
    api.given_authentication('valid');

    // When
    await api.when_submitting(ScoreMother.body(overrides));

    // Then
    api.then_should_reject(400, 'Invalid score data');
  });

  // UC-B04 / FR-054
  it('should_return_only_public_player_fields_when_listing_scores', async () => {
    // Given
    const api = new RankingControllerApiTest();
    await api.given_ranked_submission();

    // When
    await api.when_reading();

    // Then
    api.then_should_return_public_username();
  });

  it('should_return_empty_list_when_public_leaderboard_has_no_scores', async () => {
    // Given
    const api = new RankingControllerApiTest();
    api.given_authentication('missing');

    // When
    await api.when_reading();

    // Then
    api.then_should_return_empty_leaderboard();
  });

  it('should_reject_query_when_game_id_is_invalid', async () => {
    // Given
    const api = new RankingControllerApiTest();
    api.given_authentication('missing');

    // When
    await api.when_reading('unknown');

    // Then
    api.then_should_reject(400, 'Invalid leaderboard query');
  });
});
