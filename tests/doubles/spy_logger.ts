import type { ILogger } from '../../src/adapters/logging/i_logger.js';

export interface ErrorLogEntry {
  readonly message: string;
  readonly error?: unknown;
}

/**
 * Spy logger capturing observable cross-cutting log output without external I/O.
 */
export class SpyLogger implements ILogger {
  readonly infos: string[] = [];
  readonly errors: ErrorLogEntry[] = [];

  info(message: string): void {
    this.infos.push(message);
  }

  error(message: string, error?: unknown): void {
    this.errors.push({ message, error });
  }
}
