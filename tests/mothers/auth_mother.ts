import { randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

import type { AuthRequest } from '../../src/application/models/auth_request.js';
import type { TokenPayload } from '../../src/application/ports/i_token_provider.js';
import { User } from '../../src/domain/user.js';

export type JwtTamperCondition =
  | 'invalid'
  | 'altered'
  | 'expired'
  | 'wrong_algorithm'
  | 'missing_expiration'
  | 'invalid_subject';

/**
 * Object Mother encapsulating deterministic and randomized auth test data.
 */
export const AuthMother = {
  defaultEmail: 'player@example.com',
  defaultPassword: 'example-password',

  validRequest(overrides?: Partial<AuthRequest>): AuthRequest {
    return {
      email: overrides?.email ?? ' PLAYER@EXAMPLE.COM ',
      password: overrides?.password ?? 'SecurePass123',
    };
  },

  httpCredentials(overrides?: Partial<AuthRequest>): AuthRequest {
    return {
      email: overrides?.email ?? this.defaultEmail,
      password: overrides?.password ?? this.defaultPassword,
    };
  },

  uniqueHttpCredentials(): AuthRequest {
    return {
      email: `player-${randomUUID()}@example.com`,
      password: 'test-password',
    };
  },

  blankEmailRequest(password = 'SecurePass123'): AuthRequest {
    return { email: '   ', password };
  },

  shortPasswordRequest(email = 'player@example.com'): AuthRequest {
    return { email, password: '123' };
  },

  emptyPasswordRequest(email = 'player@example.com'): AuthRequest {
    return { email, password: '' };
  },

  wrongPasswordHttpRequest(): AuthRequest {
    return { email: this.defaultEmail, password: 'wrong-password' };
  },

  unknownHttpRequest(): AuthRequest {
    return { email: 'unknown@example.com', password: this.defaultPassword };
  },

  user(overrides?: {
    id?: string;
    email?: string;
    passwordHash?: string;
    createdAt?: Date;
  }): User {
    return new User(
      overrides?.id ?? 'user-001',
      overrides?.email ?? this.defaultEmail,
      overrides?.passwordHash ?? 'stored-hash',
      overrides?.createdAt ?? new Date('2026-12-09T00:00:00Z'),
    );
  },

  tokenPayload(sub = 'user-001'): TokenPayload {
    return { sub };
  },

  jwtSecret(): string {
    return randomBytes(32).toString('hex');
  },

  tamperedJwt(condition: JwtTamperCondition, validSecret: string): string {
    const tokens: Record<JwtTamperCondition, string> = {
      invalid: 'invalid',
      altered: jwt.sign({ sub: 'user' }, randomBytes(32), {
        algorithm: 'HS256',
        expiresIn: 60,
      }),
      expired: jwt.sign({ sub: 'user' }, validSecret, {
        algorithm: 'HS256',
        expiresIn: -60,
      }),
      wrong_algorithm: jwt.sign({ sub: 'user' }, validSecret, {
        algorithm: 'HS384',
        expiresIn: 60,
      }),
      missing_expiration: jwt.sign({ sub: 'user' }, validSecret, {
        algorithm: 'HS256',
      }),
      invalid_subject: jwt.sign({ sub: 123 }, validSecret, {
        algorithm: 'HS256',
        expiresIn: 60,
      }),
    };
    return tokens[condition];
  },
};
