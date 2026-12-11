import type { ILogger } from '../../adapters/logging/i_logger.js';

/**
 * Default stdout/stderr logger driver implementing [ILogger].
 */
export class ConsoleLogger implements ILogger {
  info(message: string): void {
    console.info(`[HexaBlock API INFO] ${message}`);
  }

  error(message: string, error?: unknown): void {
    if (error === undefined) {
      console.error(`[HexaBlock API ERROR] ${message}`);
      return;
    }
    console.error(`[HexaBlock API ERROR] ${message}`, error);
  }
}
