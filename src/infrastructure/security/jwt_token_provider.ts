import jwt from 'jsonwebtoken';

import { AuthenticationError } from '../../application/auth_errors.js';
import type { ITokenProvider, TokenPayload } from '../../application/ports/i_token_provider.js';

const algorithm = 'HS256';

export class JwtTokenProvider implements ITokenProvider {
  constructor(
    private readonly secret: string,
    private readonly ttlSeconds: number,
  ) {
    if (Buffer.byteLength(secret.trim()) < 32) {
      throw new Error('JWT_SECRET must contain at least 32 bytes');
    }
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error('JWT_TTL_SECONDS must be a positive integer');
    }
  }

  sign({ sub }: TokenPayload): string {
    return jwt.sign({ sub }, this.secret, {
      algorithm,
      expiresIn: this.ttlSeconds,
    });
  }

  verify(token: string): TokenPayload {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: [algorithm] });
      if (typeof payload !== 'string' && typeof payload.sub === 'string' && payload.sub.trim() && Number.isFinite(payload.exp)) {
        return { sub: payload.sub };
      }
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }

    throw new AuthenticationError('Invalid or expired token');
  }
}
