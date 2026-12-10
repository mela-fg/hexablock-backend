
/**
 * Abstraction for secure password hashing.
 *
 * The application does not depend directly on
 * bcrypt, argon2 or any specific library.
 */
export interface IPasswordHasher {

  /**
   * Generates a secure hash from a plain password.
   */
  hash(plain: string): Promise<string>;

  /**
   * Verifies a password against a stored hash.
   */
  verify(
    plain: string,
    hashed: string,
  ): Promise<boolean>;
}
