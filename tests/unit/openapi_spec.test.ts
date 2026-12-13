import { it } from 'vitest';

import { OpenApiSpecApiTest } from '../api/openapi_spec_api_test.js';

it('should_describe_existing_operations_when_openapi_json_is_requested', async () => {
  // Given
  const api = new OpenApiSpecApiTest();
  api.given_documented_operations();

  // When
  await api.when_loading_openapi_and_health();

  // Then
  api.then_should_describe_actual_operations();
});
