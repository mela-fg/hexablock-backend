import type { IUseCase } from '../../application/i_use_case.js';
import type { ILogger } from '../logging/i_logger.js';

/**
 * SOLID Decorator implementing AOP tracing, execution timing, and error
 * reporting around any backend [IUseCase] without modifying business logic.
 */
export class LoggingUseCaseDecorator<TRequest, TResponse>
  implements IUseCase<TRequest, TResponse>
{
  constructor(
    private readonly inner: IUseCase<TRequest, TResponse>,
    private readonly logger: ILogger,
    private readonly useCaseName?: string,
  ) {}

  async execute(request: TRequest): Promise<TResponse> {
    const label = this.useCaseName ?? this.inner.constructor.name;
    const startMs = Date.now();
    this.logger.info(`Starting ${label}`);
    try {
      const response = await this.inner.execute(request);
      this.logger.info(`Completed ${label} in ${Date.now() - startMs}ms`);
      return response;
    } catch (error) {
      this.logger.error(
        `Failed ${label} after ${Date.now() - startMs}ms`,
        error,
      );
      throw error;
    }
  }
}
