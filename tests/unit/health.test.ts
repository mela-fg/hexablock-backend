import { describe, it } from 'vitest';

import { HealthApiTest } from '../api/health_api_test.js';

describe('GET /health', () => {
  it('should_return_ok_status_when_health_endpoint_is_called', async () => {
    // Given
    const api = new HealthApiTest();
    api.given_health_app();

    // When
    await api.when_calling_health();

    // Then
    api.then_should_return_ok_status();
  });
});
