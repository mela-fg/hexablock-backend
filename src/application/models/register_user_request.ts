
/**
 * Input data required to register a new user.
 *
 * The client provides the email and password.
 * The system generates the user's ID, password hash
 * and creation date.
 */
export interface RegisterUserRequest {
  email: string;
  password: string;
}
