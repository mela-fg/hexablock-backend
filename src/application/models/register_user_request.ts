import type { AuthRequest } from './auth_request.js';

export interface RegisterUserRequest extends AuthRequest {
  username: string;
}
