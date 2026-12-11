import { expect, vi } from 'vitest';

import { LoggingUseCaseDecorator } from '../../src/adapters/aop/logging_use_case_decorator.js';
import type { ILogger } from '../../src/adapters/logging/i_logger.js';
import type { IUseCase } from '../../src/application/i_use_case.js';

/**
 * Test API builder for [LoggingUseCaseDecorator].
 */
export class LoggingUseCaseDecoratorApiTest {
  private logger!: ILogger;
  private decorator!: LoggingUseCaseDecorator<string, string>;
  private result: string | undefined;
  private executionPromise!: Promise<string>;

  given_successful_use_case(responseValue = 'ok'): void {
    this.result = undefined;
    this.logger = { info: vi.fn(), error: vi.fn() };
    const inner: IUseCase<string, string> = {
      execute: vi.fn(async () => responseValue),
    };
    this.decorator = new LoggingUseCaseDecorator(
      inner,
      this.logger,
      'SampleUseCase',
    );
  }

  given_failing_use_case(errorMessage = 'boom'): void {
    this.result = undefined;
    this.logger = { info: vi.fn(), error: vi.fn() };
    const inner: IUseCase<string, string> = {
      execute: vi.fn(async () => {
        throw new Error(errorMessage);
      }),
    };
    this.decorator = new LoggingUseCaseDecorator(
      inner,
      this.logger,
      'SampleUseCase',
    );
  }

  async when_executing(input = 'req'): Promise<void> {
    this.result = await this.decorator.execute(input);
  }

  when_executing_expecting_failure(input = 'req'): void {
    this.executionPromise = this.decorator.execute(input);
  }

  then_should_log_execution_and_return(expectedResult = 'ok'): void {
    expect(this.result).toBe(expectedResult);
    expect(this.logger.info).toHaveBeenCalledWith('Starting SampleUseCase');
    expect(this.logger.info).toHaveBeenCalledWith(
      expect.stringMatching(/^Completed SampleUseCase in \d+ms$/),
    );
    expect(this.logger.error).not.toHaveBeenCalled();
  }

  async then_should_log_error_and_rethrow(expectedMessage = 'boom'): Promise<void> {
    await expect(this.executionPromise).rejects.toThrow(expectedMessage);
    expect(this.logger.info).toHaveBeenCalledWith('Starting SampleUseCase');
    expect(this.logger.error).toHaveBeenCalledWith(
      expect.stringMatching(/^Failed SampleUseCase after \d+ms$/),
      expect.any(Error),
    );
  }
}
