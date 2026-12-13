import { AuthenticationError } from '../../src/application/auth_errors.js';
import type { ITokenProvider, TokenPayload } from '../../src/application/ports/i_token_provider.js';

/**
 * Deterministic in-memory token provider for isolated application use-case unit tests.
 */
export class FakeTokenProvider implements ITokenProvider {
  private static readonly prefix = 'fake-jwt:';

  sign({ sub }: TokenPayload): string {
    return `${FakeTokenProvider.prefix}${sub}`;
  }

  verify(token: string): TokenPayload {
    if (token.startsWith(FakeTokenProvider.prefix)) {
      const sub = token.slice(FakeTokenProvider.prefix.length).trim();
      if (sub.length > 0) {
        return { sub };
      }
    }
    throw new AuthenticationError('Invalid or expired token');
  }
}
