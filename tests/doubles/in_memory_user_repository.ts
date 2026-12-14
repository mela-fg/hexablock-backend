import { ConflictError } from '../../src/application/auth_errors.js';
import type { IUserRepository } from '../../src/application/ports/i_user_repository.js';
import type { User } from '../../src/domain/user.js';

/**
 * In-memory fake user repository enforcing normalized email uniqueness.
 */
export class InMemoryUserRepository implements IUserRepository {
  private readonly users = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    return this.users.get(email) ?? null;
  }

  async findByUsername(username: string): Promise<User | null> {
    return [...this.users.values()].find((user) => user.username === username) ?? null;
  }

  async save(user: User): Promise<User> {
    if (this.users.has(user.email)) {
      throw new ConflictError('Email already registered');
    }
    if ([...this.users.values()].some((stored) => stored.username === user.username)) {
      throw new ConflictError('Username already registered');
    }
    this.users.set(user.email, user);
    return user;
  }
}

/**
 * Failing user repository stub simulating unexpected storage failures.
 */
export class FailingUserRepository implements IUserRepository {
  constructor(private readonly message = 'Database connection details') {}

  async findByEmail(): Promise<never> {
    throw new Error(this.message);
  }

  async findByUsername(): Promise<never> {
    throw new Error(this.message);
  }

  async save(): Promise<never> {
    throw new Error(this.message);
  }
}
