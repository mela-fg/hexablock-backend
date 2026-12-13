import { expect } from 'vitest';

import type { AuthRequest } from '../../src/application/models/auth_request.js';
import type { AuthResponse } from '../../src/application/models/auth_response.js';
import { LoginUseCase } from '../../src/application/use_cases/login_use_case.js';
import { FakePasswordHasher } from '../doubles/fake_password_hasher.js';
import { FakeTokenProvider } from '../doubles/fake_token_provider.js';
import { InMemoryUserRepository } from '../doubles/in_memory_user_repository.js';
import { AuthMother } from '../mothers/auth_mother.js';

/**
 * Test API builder for [LoginUseCase].
 */
export class LoginUseCaseApiTest {
  private users!: InMemoryUserRepository;
  private hasher!: FakePasswordHasher;
  private tokens!: FakeTokenProvider;
  private useCase!: LoginUseCase;
  private requestPayload!: AuthRequest;
  private execution!: Promise<AuthResponse>;

  private setupDependencies(): void {
    this.users = new InMemoryUserRepository();
    this.hasher = new FakePasswordHasher();
    this.tokens = new FakeTokenProvider();
    this.useCase = new LoginUseCase(this.users, this.hasher, this.tokens);
  }

  private async seedRegisteredUser(password = 'SecurePass123'): Promise<void> {
    const passwordHash = await this.hasher.hash(password);
    await this.users.save(AuthMother.user({ passwordHash }));
  }

  async given_valid_credentials(): Promise<void> {
    this.setupDependencies();
    await this.seedRegisteredUser('SecurePass123');
    this.requestPayload = AuthMother.validRequest();
  }

  given_missing_user(): void {
    this.setupDependencies();
    this.requestPayload = AuthMother.validRequest({
      email: 'unknown@example.com',
    });
  }

  async given_wrong_password(): Promise<void> {
    this.setupDependencies();
    await this.seedRegisteredUser('SecurePass123');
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
    expect(this.tokens.verify(result.accessToken)).toEqual({ sub: 'user-001' });
    expect(result).not.toHaveProperty('passwordHash');
  }

  async then_should_reject_missing_user(): Promise<void> {
    await expect(this.execution).rejects.toThrow('Invalid email or password');
  }

  async then_should_reject_incorrect_password(): Promise<void> {
    await expect(this.execution).rejects.toThrow('Invalid email or password');
  }

  async then_should_reject_validation(expectedMessage: string): Promise<void> {
    await expect(this.execution).rejects.toThrow(expectedMessage);
  }
}
