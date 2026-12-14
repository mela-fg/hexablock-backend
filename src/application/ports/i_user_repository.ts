
import type { User } from "../../domain/user.js";

/**
 * Abstraction for user persistence.
 *
 * Application use cases depend on this interface
 * instead of a concrete database implementation.
 */
export interface IUserRepository {

  /**
   * Finds a user by email.
   * Returns null when the user does not exist.
   */
  findByEmail(email: string): Promise<User | null>;

  findByUsername(username: string): Promise<User | null>;

  /**
   * Persists a user and returns the stored user. Conflicts on email or username must be rejected.
   */
  save(user: User): Promise<User>;
}
