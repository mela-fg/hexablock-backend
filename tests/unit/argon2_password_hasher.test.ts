import { describe, it } from 'vitest';

import { Argon2PasswordHasherApiTest } from '../api/argon2_password_hasher_api_test.js';

describe('Argon2PasswordHasher', () => {
  it('should_verify_password_when_candidate_matches_argon2id_hash', async () => {
    // Given
    const api = new Argon2PasswordHasherApiTest();
    api.given_plain_password('SecurePass123');

    // When
    await api.when_hashing_and_verifying('SecurePass123');

    // Then
    api.then_should_produce_argon2id_hash_and_match();
  });

  it('should_reject_password_when_candidate_does_not_match_argon2id_hash', async () => {
    // Given
    const api = new Argon2PasswordHasherApiTest();
    await api.given_hashed_password('SecurePass123');

    // When
    await api.when_verifying('WrongPass123');

    // Then
    api.then_should_reject_mismatched_password();
  });
});
