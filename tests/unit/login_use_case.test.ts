import { beforeEach, describe, it } from 'vitest';

import { LoginUseCaseApiTest } from '../api/login_use_case_api_test.js';

describe('LoginUseCase', () => {
  let api: LoginUseCaseApiTest;

  beforeEach(() => {
    api = new LoginUseCaseApiTest();
  });

  it('should_login_when_credentials_are_valid', async () => {
    // Given
    await api.given_valid_credentials();

    // When
    api.when_executing();

    // Then
    await api.then_should_return_authenticated_session();
  });

  it('should_reject_login_when_user_does_not_exist', async () => {
    // Given
    api.given_missing_user();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_missing_user();
  });

  it('should_reject_login_when_password_is_incorrect', async () => {
    // Given
    await api.given_wrong_password();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_incorrect_password();
  });

  it('should_reject_login_when_email_is_empty', async () => {
    // Given
    api.given_blank_email();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_validation('Email is required');
  });

  it('should_reject_login_when_password_is_empty', async () => {
    // Given
    api.given_empty_password();

    // When
    api.when_executing();

    // Then
    await api.then_should_reject_validation('Password is required');
  });
});
