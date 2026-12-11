import { Algorithm, hash, verify } from '@node-rs/argon2';

import type { IPasswordHasher } from '../../application/ports/i_password_hasher.js';

export class Argon2PasswordHasher implements IPasswordHasher {
  hash(plain: string): Promise<string> {
    return hash(plain, {
      algorithm: Algorithm.Argon2id,
      memoryCost: 19 * 1024,
      timeCost: 2,
      parallelism: 1,
    });
  }

  verify(plain: string, hashed: string): Promise<boolean> {
    return verify(hashed, plain);
  }
}
