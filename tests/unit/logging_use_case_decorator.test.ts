import { describe, it } from 'vitest';

import { LoggingUseCaseDecoratorApiTest } from '../api/logging_use_case_decorator_api_test.js';

describe('LoggingUseCaseDecorator (SOLID AOP)', () => {
  it('should_log_execution_and_timing_when_inner_use_case_succeeds', async () => {
    // Given
    const api = new LoggingUseCaseDecoratorApiTest();
    api.given_successful_use_case('ok');

    // When
    await api.when_executing('req');

    // Then
    api.then_should_log_execution_and_return('ok');
  });

  it('should_log_error_and_rethrow_when_inner_use_case_fails', async () => {
    // Given
    const api = new LoggingUseCaseDecoratorApiTest();
    api.given_failing_use_case('boom');

    // When
    api.when_executing_expecting_failure('req');

    // Then
    await api.then_should_log_error_and_rethrow('boom');
  });
});
