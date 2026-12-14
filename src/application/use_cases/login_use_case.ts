import { AuthenticationError, ValidationError } from "../auth_errors.js";

import type { IUseCase } from "../i_use_case.js";

import type { AuthRequest } from "../models/auth_request.js";
import type { AuthResponse } from "../models/auth_response.js";

import type { IUserRepository } from "../ports/i_user_repository.js";
import type { IPasswordHasher } from "../ports/i_password_hasher.js";
import type { ITokenProvider } from "../ports/i_token_provider.js";

/**
 * Application service responsible for authenticating users.
 */
export class LoginUseCase
  implements IUseCase<AuthRequest, AuthResponse>
{
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenProvider,
  ) {}

  async execute(
    request: AuthRequest,
  ): Promise<AuthResponse> {

    // 1. Normalize user email.
    const email = request.email.trim().toLowerCase();

    // 2. Validate basic input rules.
    if (!email) {
      throw new ValidationError("Email is required");
    }

    if (!request.password) {
      throw new ValidationError("Password is required");
    }

    // 3. Find user by email.
    const user = await this.users.findByEmail(email);

    if (user === null) {
      throw new AuthenticationError("Invalid email or password");
    }

    // 4. Verify password.
    const passwordIsValid = await this.hasher.verify(
      request.password,
      user.passwordHash,
    );

    if (!passwordIsValid) {
      throw new AuthenticationError("Invalid email or password");
    }

    // 5. Generate authentication token.
    const accessToken = this.tokens.sign({
      sub: user.id,
    });

    // 6. Return safe authentication data.
    return {
      userId: user.id,
      email: user.email,
      username: user.username,
      accessToken,
    };
  }
}
