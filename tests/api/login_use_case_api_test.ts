import { expect, vi } from 'vitest';

import type { AuthRequest } from '../../src/application/models/auth_request.js';
import type { AuthResponse } from '../../src/application/models/auth_response.js';
import type { IPasswordHasher } from '../../src/application/ports/i_password_hasher.js';
import type {
  ITokenProvider,
  TokenPayload,
} from '../../src/application/ports/i_token_provider.js';
import type { IUserRepository } from '../../src/application/ports/i_user_repository.js';
import { LoginUseCase } from '../../src/application/use_cases/login_use_case.js';
import type { User } from '../../src/domain/user.js';
import { AuthMother } from '../mothers/auth_mother.js';

/**
 * Test API builder for [LoginUseCase].
 */
export class LoginUseCaseApiTest {
  private users!: IUserRepository;
  private hasher!: IPasswordHasher;
  private tokens!: ITokenProvider;
  private useCase!: LoginUseCase;
  private requestPayload!: AuthRequest;
  private execution!: Promise<AuthResponse>;

  private setupDependencies(options?: {
    foundUser?: User | null;
    passwordValid?: boolean;
  }): void {
    const foundUser =
      options?.foundUser === undefined ? AuthMother.user() : options.foundUser;
    const passwordValid = options?.passwordValid ?? true;

    this.users = {
      findByEmail: vi.fn(async () => foundUser),
      save: vi.fn(async (savedUser: User) => savedUser),
    };
    this.hasher = {
      hash: vi.fn(async () => 'stored-hash'),
      verify: vi.fn(async () => passwordValid),
    };
    this.tokens = {
      sign: vi.fn(() => 'token-123'),
      verify: vi.fn((): TokenPayload => AuthMother.tokenPayload()),
    };
    this.useCase = new LoginUseCase(this.users, this.hasher, this.tokens);
  }

  given_valid_credentials(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.validRequest();
  }

  given_missing_user(): void {
    this.setupDependencies({ foundUser: null });
    this.requestPayload = AuthMother.validRequest({
      email: 'unknown@example.com',
    });
  }

  given_wrong_password(): void {
    this.setupDependencies({ passwordValid: false });
    this.requestPayload = AuthMother.validRequest({
      email: AuthMother.defaultEmail,
      password: 'WrongPassword',
    });
  }

  given_blank_email(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.blankEmailRequest();
  }

  given_empty_password(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.emptyPasswordRequest();
  }

  when_executing(): void {
    this.execution = this.useCase.execute(this.requestPayload);
  }

  async then_should_return_authenticated_session(): Promise<void> {
    const result = await this.execution;
    expect(result.userId).toBe('user-001');
    expect(result.email).toBe('player@example.com');
    expect(result.accessToken).toBe('token-123');
    expect(this.users.findByEmail).toHaveBeenCalledWith('player@example.com');
    expect(this.hasher.verify).toHaveBeenCalledWith(
      'SecurePass123',
      'stored-hash',
    );
    expect(this.tokens.sign).toHaveBeenCalledWith({ sub: 'user-001' });
    expect(result).not.toHaveProperty('passwordHash');
  }

  async then_should_reject_missing_user(): Promise<void> {
    await expect(this.execution).rejects.toThrow('Invalid email or password');
    expect(this.hasher.verify).not.toHaveBeenCalled();
    expect(this.tokens.sign).not.toHaveBeenCalled();
  }

  async then_should_reject_incorrect_password(): Promise<void> {
    await expect(this.execution).rejects.toThrow('Invalid email or password');
    expect(this.tokens.sign).not.toHaveBeenCalled();
  }

  async then_should_reject_validation(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
    expect(this.users.findByEmail).not.toHaveBeenCalled();
  }
}
