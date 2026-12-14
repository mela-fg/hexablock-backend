import { beforeEach, describe, it } from 'vitest';

import { AuthHttpApiTest } from '../api/auth_http_api_test.js';
import { AuthMother, type JwtTamperCondition } from '../mothers/auth_mother.js';

describe('Authentication HTTP', () => {
  let api: AuthHttpApiTest;

  beforeEach(() => {
    api = new AuthHttpApiTest();
  });

  it('should_return_safe_session_when_registration_succeeds', async () => {
    // Given
    api.given_in_memory_auth_app();

    // When
    await api.when_registering(
      AuthMother.httpCredentials({ email: ' PLAYER@Example.com ', username: ' Player_01 ' }) as unknown as Record<string, unknown>,
    );

    // Then
    await api.then_should_return_registered_session_and_log();
  });

  it('should_return_conflict_when_email_is_registered_concurrently', async () => {
    // Given
    api.given_in_memory_auth_app();

    // When
    await api.when_registering_concurrently();

    // Then
    api.then_should_reject_concurrent_duplicate_email();
  });

  it.each([
    // UC-B01 / FR-054
    ...AuthMother.invalidUsernameRequests(),
    ['password_is_too_short', AuthMother.shortPasswordRequest()],
    ['email_is_invalid', AuthMother.httpCredentials({ email: 'invalid-email' })],
  ])('should_return_bad_request_when_%s', async (_condition, payload) => {
    // Given
    api.given_in_memory_auth_app();

    // When
    await api.when_registering(payload as unknown as Record<string, unknown>);

    // Then
    api.then_should_return_error(400, 'Invalid registration data');
  });

  // UC-B01 / FR-054
  it('should_return_conflict_when_username_differs_only_by_case', async () => {
    // Given
    await api.given_existing_registered_user();

    // When
    await api.when_registering(AuthMother.httpCredentials({
      email: 'other@example.com', username: ' PLAYER_01 ',
    }));

    // Then
    api.then_should_return_error(409, 'Username already registered');
  });

  it('should_return_bad_request_when_json_is_malformed', async () => {
    // Given
    api.given_in_memory_auth_app();

    // When
    await api.when_sending_malformed_login_json();

    // Then
    api.then_should_return_error(400, 'Invalid request body');
  });

  it('should_return_safe_session_when_login_succeeds', async () => {
    // Given
    await api.given_existing_registered_user();

    // When
    await api.when_logging_in(AuthMother.loginCredentials());

    // Then
    api.then_should_return_logged_in_session_and_log();
  });

  it.each([
    ['password_is_wrong', AuthMother.wrongPasswordHttpRequest()],
    ['user_is_missing', AuthMother.unknownHttpRequest()],
  ])('should_return_unauthorized_when_%s', async (_condition, payload) => {
    // Given
    await api.given_existing_registered_user();

    // When
    await api.when_logging_in(payload);

    // Then
    api.then_should_return_error(401, 'Invalid email or password');
  });

  it('should_hide_internal_details_when_repository_fails', async () => {
    // Given
    api.given_failing_user_repository();

    // When
    await api.when_logging_in(AuthMother.loginCredentials());

    // Then
    api.then_should_log_error_and_mask_internal_details();
  });
});

describe('Bearer authentication HTTP', () => {
  let api: AuthHttpApiTest;

  beforeEach(() => {
    api = new AuthHttpApiTest();
  });

  it('should_use_verified_subject_when_request_sends_another_user_id', async () => {
    // Given
    api.given_protected_route_with_valid_token('verified-user');

    // When
    await api.when_calling_protected_route({ userId: 'client-value' });

    // Then
    api.then_should_expose_verified_subject('verified-user');
  });

  it.each([
    'invalid',
    'altered',
    'expired',
    'wrong_algorithm',
    'missing_expiration',
    'invalid_subject',
  ] as const)(
    'should_return_unauthorized_when_jwt_is_%s',
    async (condition: JwtTamperCondition) => {
      // Given
      api.given_protected_route_with_tampered_token(condition);

      // When
      await api.when_calling_protected_route();

      // Then
      api.then_should_return_error(401, 'Invalid or expired token');
    },
  );
});
