import { expect } from 'vitest';

import type { RegisterUserRequest } from '../../src/application/models/register_user_request.js';
import type { AuthResponse } from '../../src/application/models/auth_response.js';
import { RegisterUserUseCase } from '../../src/application/use_cases/register_user_use_case.js';
import { FakePasswordHasher } from '../doubles/fake_password_hasher.js';
import { FakeTokenProvider } from '../doubles/fake_token_provider.js';
import { InMemoryUserRepository } from '../doubles/in_memory_user_repository.js';
import { AuthMother } from '../mothers/auth_mother.js';

/**
 * Test API builder for [RegisterUserUseCase].
 */
export class RegisterUserUseCaseApiTest {
  private static readonly fixedNow = new Date('2026-12-09T12:00:00.000Z');
  private userRepository!: InMemoryUserRepository;
  private passwordHasher!: FakePasswordHasher;
  private tokenProvider!: FakeTokenProvider;
  private useCase!: RegisterUserUseCase;
  private requestPayload!: RegisterUserRequest;
  private execution!: Promise<AuthResponse>;

  private setupDependencies(): void {
    this.userRepository = new InMemoryUserRepository();
    this.passwordHasher = new FakePasswordHasher();
    this.tokenProvider = new FakeTokenProvider();
    this.useCase = new RegisterUserUseCase(
      this.userRepository,
      this.passwordHasher,
      this.tokenProvider,
      () => 'user-001',
      () => RegisterUserUseCaseApiTest.fixedNow,
    );
  }

  given_valid_registration_request(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.registrationRequest({ username: ' PLAYER_01 ' });
  }

  async given_existing_registered_email(): Promise<void> {
    this.setupDependencies();
    await this.userRepository.save(AuthMother.user({ id: 'existing-001' }));
    this.requestPayload = AuthMother.registrationRequest({
      email: AuthMother.defaultEmail,
    });
  }

  given_short_password_request(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.registrationRequest({ password: '123' });
  }

  given_blank_email_request(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.registrationRequest({ email: ' ' });
  }

  when_executing(): void {
    this.execution = this.useCase.execute(this.requestPayload);
  }

  async then_should_register_normalized_user_without_hash(): Promise<void> {
    const result = await this.execution;
    expect(result.username).toBe(AuthMother.defaultUsername);
    expect(result.email).toBe('player@example.com');
    expect(result.userId).toBe('user-001');
    expect(this.tokenProvider.verify(result.accessToken)).toEqual({
      sub: 'user-001',
    });
    expect(result).not.toHaveProperty('passwordHash');

    const storedUser = await this.userRepository.findByEmail('player@example.com');
    expect(storedUser).not.toBeNull();
    expect(storedUser?.id).toBe('user-001');
    expect(storedUser?.email).toBe('player@example.com');
    expect(storedUser?.username).toBe(AuthMother.defaultUsername);
    expect(storedUser?.createdAt).toEqual(RegisterUserUseCaseApiTest.fixedNow);
    expect(storedUser?.passwordHash).not.toBe(this.requestPayload.password);
    await expect(
      this.passwordHasher.verify(
        this.requestPayload.password,
        storedUser!.passwordHash,
      ),
    ).resolves.toBe(true);
  }

  async then_should_reject_conflict(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
    const storedUser = await this.userRepository.findByEmail(AuthMother.defaultEmail);
    expect(storedUser?.id).toBe('existing-001');
  }

  async then_should_reject_validation(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
    const normalizedEmail = this.requestPayload.email.trim().toLowerCase();
    await expect(
      this.userRepository.findByEmail(normalizedEmail || AuthMother.defaultEmail),
    ).resolves.toBeNull();
  }
}
