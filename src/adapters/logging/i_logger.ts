/**
 * Logging contract for Layer 3 AOP decorators and infrastructure adapters.
 */
export interface ILogger {
  info(message: string): void;
  error(message: string, error?: unknown): void;
}
