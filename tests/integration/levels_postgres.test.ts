import { it } from 'vitest';

import { PostgresLevelRepositoryApiTest } from '../api/postgres_level_repository_api_test.js';

const connectionString = process.env.LEVEL_TEST_DATABASE_URL;

it.skipIf(!connectionString)('should_keep_latest_level_when_postgres_receives_stale_and_competing_versions', async () => {
  // Given
  const api = new PostgresLevelRepositoryApiTest();
  try {
    await api.given_two_connections_and_existing_level(connectionString!);

    // When
    await api.when_competing_versions_are_written_and_levels_are_read();

    // Then
    api.then_should_read_latest_json_and_keep_variants_separate();
  } finally {
    await api.dispose();
  }
});
