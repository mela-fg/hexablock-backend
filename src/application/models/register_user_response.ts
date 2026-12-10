
/**
 * Data returned after successful registration.
 *
 * Never expose the user's password hash.
 */
export interface RegisterUserResponse {
  userId: string;
  email: string;
  accessToken: string;
}
