/**
 * Email and password credentials. Registration extends this contract.
 */
export interface AuthRequest {
  email: string;
  password: string;
}
