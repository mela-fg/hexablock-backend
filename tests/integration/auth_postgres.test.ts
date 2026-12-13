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
