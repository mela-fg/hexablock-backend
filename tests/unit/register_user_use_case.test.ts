import { beforeEach, describe, it } from 'vitest';

import { RegisterUserUseCaseApiTest } from '../api/register_user_use_case_api_test.js';

describe('RegisterUserUseCase', () => {
  let api: RegisterUserUseCaseApiTest;

  beforeEach(() => {
    api = new RegisterUserUseCaseApiTest();
  });

  it('should_register_user_when_request_is_valid', async () => {
    // Given
    api.given_valid_registration_request();

    // When
    api.when_executing();

    // Then
    await api.then_should_register_normalized_user_without_hash();
  });

  it('should_reject_registration_when_email_already_exists', async () => {
    // Given
    await api.given_existing_registered_email();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_conflict('Email already registered');
  });

  it('should_reject_registration_when_password_is_too_short', async () => {
    // Given
    api.given_short_password_request();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_validation(
      'Password must contain at least 8 characters',
    );
  });

  it('should_reject_registration_when_email_is_empty', async () => {
    // Given
    api.given_blank_email_request();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_validation('Email is required');
  });
});
