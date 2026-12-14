import { randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

import type { AuthRequest } from '../../src/application/models/auth_request.js';
import type { RegisterUserRequest } from '../../src/application/models/register_user_request.js';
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
  defaultUsername: 'player_01',
  defaultEmail: 'player@example.com',
  defaultPassword: 'example-password',

  validRequest(overrides?: Partial<AuthRequest>): AuthRequest {
    return {
      email: overrides?.email ?? ' PLAYER@EXAMPLE.COM ',
      password: overrides?.password ?? 'SecurePass123',
    };
  },

  loginCredentials(): AuthRequest {
    return { email: this.defaultEmail, password: this.defaultPassword };
  },

  registrationRequest(overrides?: Partial<RegisterUserRequest>): RegisterUserRequest {
    return { ...this.validRequest(), username: this.defaultUsername, ...overrides };
  },

  httpCredentials(overrides?: Partial<RegisterUserRequest>): RegisterUserRequest {
    return {
      username: overrides?.username ?? this.defaultUsername,
      email: overrides?.email ?? this.defaultEmail,
      password: overrides?.password ?? this.defaultPassword,
    };
  },

  uniqueHttpCredentials(): RegisterUserRequest {
    return {
      email: `player-${randomUUID()}@example.com`,
      username: `u_${randomBytes(9).toString('hex')}`,
      password: 'test-password',
    };
  },

  blankEmailRequest(password = 'SecurePass123'): AuthRequest {
    return { email: '   ', password };
  },

  shortPasswordRequest(email = 'player@example.com'): RegisterUserRequest {
    return { email, password: '123', username: this.defaultUsername };
  },

  invalidUsernameRequests(): [string, object][] {
    return [
      ['username_is_missing', this.loginCredentials()],
      ['username_is_too_short', this.httpCredentials({ username: 'ab' })],
      ['username_is_too_long', this.httpCredentials({ username: 'a'.repeat(21) })],
      ['username_contains_a_hyphen', this.httpCredentials({ username: 'user-name' })],
      ['username_contains_non_ascii', this.httpCredentials({ username: '\u212Aate' })],
    ];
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
    username?: string;
    passwordHash?: string;
    createdAt?: Date;
  }): User {
    return new User(
      overrides?.id ?? 'user-001',
      overrides?.email ?? this.defaultEmail,
      overrides?.username ?? this.defaultUsername,
      overrides?.passwordHash ?? 'stored-hash',
      overrides?.createdAt ?? new Date('2026-12-09T00:00:00Z'),
    );
  },

  tokenPayload(sub = 'user-001'): TokenPayload {
    return { sub };
  },

  uuid(): string {
    return randomUUID();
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
