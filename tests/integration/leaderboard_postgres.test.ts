import { it } from 'vitest';

import { PostgresScoreRepositoryApiTest } from '../api/postgres_score_repository_api_test.js';

const connectionString = process.env.LEADERBOARD_TEST_DATABASE_URL;

it.skipIf(!connectionString)('should_persist_and_rank_scores_when_reading_from_another_postgres_connection', async () => {
  // Given
  const api = new PostgresScoreRepositoryApiTest();
  try {
    await api.given_ranked_scores_in_an_isolated_database(connectionString!);

    // When
    await api.when_submitting_and_reading_from_another_connection();

    // Then
    api.then_should_persist_and_return_scoped_rankings();
  } finally {
    await api.dispose();
  }
});
