import { it } from 'vitest';

import { SubmitScoreUseCaseApiTest } from '../api/submit_score_use_case_api_test.js';

it('should_persist_and_return_score_when_submitted', async () => {
  // Given
  const api = new SubmitScoreUseCaseApiTest();
  api.given_score();

  // When
  await api.when_submitting();

  // Then
  await api.then_should_persist_and_return_score();
});
