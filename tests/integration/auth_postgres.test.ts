import { it } from 'vitest';

import { AuthPostgresApiTest } from '../api/auth_postgres_api_test.js';

const connectionString = process.env.AUTH_TEST_DATABASE_URL;

it.skipIf(!connectionString)(
  'should_preserve_user_when_login_uses_a_new_database_connection',
  async () => {
    // Given
    const api = new AuthPostgresApiTest();
    api.given_postgres_connection(connectionString!);

    try {
      // When
      await api.when_registering_and_reconnecting_for_login();

      // Then
      await api.then_should_preserve_user_and_reject_duplicate_email();
    } finally {
      await api.dispose();
    }
  },
);

// UC-B01 / FR-054
it.skipIf(!connectionString)('should_reject_one_save_when_username_is_inserted_concurrently', async () => {
  // Given
  const api = new AuthPostgresApiTest();
  api.given_postgres_connection(connectionString!);

  try {
    // When
    await api.when_saving_the_same_username_on_two_connections();

    // Then
    api.then_should_report_one_username_conflict();
  } finally {
    await api.dispose();
  }
});
