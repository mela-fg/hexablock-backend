import { expect } from 'vitest';

import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2_password_hasher.js';
import { AuthMother } from '../mothers/auth_mother.js';

/**
 * Test API builder for [Argon2PasswordHasher] contract verification.
 */
export class Argon2PasswordHasherApiTest {
  private readonly hasher = new Argon2PasswordHasher();
  private plainPassword!: string;
  private candidatePassword!: string;
  private hashedPassword!: string;
  private verificationResult!: boolean;

  given_plain_password(password = AuthMother.defaultPassword): void {
    this.plainPassword = password;
  }

  async given_hashed_password(password = AuthMother.defaultPassword): Promise<void> {
    this.plainPassword = password;
    this.hashedPassword = await this.hasher.hash(password);
  }

  async when_hashing_and_verifying(candidate = this.plainPassword): Promise<void> {
    this.candidatePassword = candidate;
    this.hashedPassword = await this.hasher.hash(this.plainPassword);
    this.verificationResult = await this.hasher.verify(
      this.candidatePassword,
      this.hashedPassword,
    );
  }

  async when_verifying(candidate: string): Promise<void> {
    this.candidatePassword = candidate;
    this.verificationResult = await this.hasher.verify(
      this.candidatePassword,
      this.hashedPassword,
    );
  }

  then_should_produce_argon2id_hash_and_match(): void {
    expect(this.hashedPassword).toMatch(/^\$argon2id\$/);
    expect(this.hashedPassword).not.toBe(this.plainPassword);
    expect(this.verificationResult).toBe(true);
  }

  then_should_reject_mismatched_password(): void {
    expect(this.verificationResult).toBe(false);
  }
}
