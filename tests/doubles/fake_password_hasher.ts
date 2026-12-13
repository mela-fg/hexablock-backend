import { createHash } from 'node:crypto';

import type { IPasswordHasher } from '../../src/application/ports/i_password_hasher.js';

/**
 * Fast, deterministic in-memory password hasher for isolated unit tests.
 * Avoids CPU-intensive native Argon2 hashing when Argon2 itself is not the SUT.
 */
export class FakePasswordHasher implements IPasswordHasher {
  private static digest(plain: string): string {
    const hash = createHash('sha256').update(plain).digest('hex');
    return `fake-sha256$${hash}`;
  }

  async hash(plain: string): Promise<string> {
    return FakePasswordHasher.digest(plain);
  }

  async verify(plain: string, hashed: string): Promise<boolean> {
    return hashed === FakePasswordHasher.digest(plain);
  }
}
