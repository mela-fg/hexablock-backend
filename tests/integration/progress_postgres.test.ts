import { it } from 'vitest';

import { ProgressPostgresApiTest } from '../api/progress_postgres_api_test.js';

const connectionString = process.env.PROGRESS_TEST_DATABASE_URL;

it.skipIf(!connectionString)('should_preserve_all_achievements_when_postgres_receives_parallel_updates', async () => {
  const api = new ProgressPostgresApiTest();
  try {
    // Given
    await api.given_isolated_postgres_and_registered_player(connectionString!);

    // When
    await api.when_sending_parallel_updates_from_separate_connections();

    // Then
    await api.then_should_preserve_all_achievements_in_one_row();
  } finally {
    await api.dispose();
  }
});
