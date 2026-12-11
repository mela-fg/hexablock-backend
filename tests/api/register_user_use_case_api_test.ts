import { expect, vi } from 'vitest';

import type { AuthRequest } from '../../src/application/models/auth_request.js';
import type { AuthResponse } from '../../src/application/models/auth_response.js';
import type { IPasswordHasher } from '../../src/application/ports/i_password_hasher.js';
import type {
  ITokenProvider,
  TokenPayload,
} from '../../src/application/ports/i_token_provider.js';
import type { IUserRepository } from '../../src/application/ports/i_user_repository.js';
import { RegisterUserUseCase } from '../../src/application/use_cases/register_user_use_case.js';
import type { User } from '../../src/domain/user.js';
import { AuthMother } from '../mothers/auth_mother.js';

/**
 * Test API builder for [RegisterUserUseCase].
 */
export class RegisterUserUseCaseApiTest {
  private userRepository!: IUserRepository;
  private passwordHasher!: IPasswordHasher;
  private tokenProvider!: ITokenProvider;
  private useCase!: RegisterUserUseCase;
  private requestPayload!: AuthRequest;
  private execution!: Promise<AuthResponse>;

  private setupDependencies(existingUser: User | null = null): void {
    this.userRepository = {
      findByEmail: vi.fn(async (): Promise<User | null> => existingUser),
      save: vi.fn(async (user: User): Promise<User> => user),
    };
    this.passwordHasher = {
      hash: vi.fn(async (plain: string): Promise<string> => `hashed:${plain}`),
      verify: vi.fn(
        async (plain: string, hashed: string): Promise<boolean> =>
          hashed === `hashed:${plain}`,
      ),
    };
    this.tokenProvider = {
      sign: vi.fn((): string => 'token-123'),
      verify: vi.fn((): TokenPayload => AuthMother.tokenPayload()),
    };
    this.useCase = new RegisterUserUseCase(
      this.userRepository,
      this.passwordHasher,
      this.tokenProvider,
      () => 'user-001',
      () => new Date('2026-12-09T12:00:00.000Z'),
    );
  }

  given_valid_registration_request(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.validRequest();
  }

  given_existing_registered_email(): void {
    this.setupDependencies(AuthMother.user({ id: 'existing-001' }));
    this.requestPayload = AuthMother.validRequest({
      email: AuthMother.defaultEmail,
    });
  }

  given_short_password_request(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.shortPasswordRequest();
  }

  given_blank_email_request(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.blankEmailRequest();
  }

  when_executing(): void {
    this.execution = this.useCase.execute(this.requestPayload);
  }

  async then_should_register_normalized_user_without_hash(): Promise<void> {
    const result = await this.execution;
    expect(result.email).toBe('player@example.com');
    expect(result.userId).toBe('user-001');
    expect(result.accessToken).toBe('token-123');
    expect(this.userRepository.findByEmail).toHaveBeenCalledWith(
      'player@example.com',
    );
    expect(this.passwordHasher.hash).toHaveBeenCalledWith('SecurePass123');
    expect(this.userRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-001',
        email: 'player@example.com',
        passwordHash: 'hashed:SecurePass123',
      }),
    );
    expect(this.tokenProvider.sign).toHaveBeenCalledWith({ sub: 'user-001' });
    expect(result).not.toHaveProperty('passwordHash');
  }

  async then_should_reject_conflict(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
    expect(this.passwordHasher.hash).not.toHaveBeenCalled();
    expect(this.userRepository.save).not.toHaveBeenCalled();
    expect(this.tokenProvider.sign).not.toHaveBeenCalled();
  }

  async then_should_reject_validation(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
    expect(this.userRepository.findByEmail).not.toHaveBeenCalled();
    expect(this.passwordHasher.hash).not.toHaveBeenCalled();
  }
}
