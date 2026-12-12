import { it } from 'vitest';

import { OpenApiDocsApiTest } from './api/openapi_docs_api_test.js';

it('should_serve_local_swagger_assets_when_docs_is_requested', async () => {
  // Given
  const api = new OpenApiDocsApiTest();
  api.given_public_docs();

  // When
  await api.when_loading_swagger_ui();

  // Then
  api.then_should_serve_local_swagger_assets();
});

it('should_describe_existing_operations_when_openapi_json_is_requested', async () => {
  // Given
  const api = new OpenApiDocsApiTest();
  api.given_public_docs();

  // When
  await api.when_loading_openapi_and_health();

  // Then
  api.then_should_describe_actual_operations();
});
