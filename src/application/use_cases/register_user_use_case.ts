import { ConflictError, ValidationError } from "../auth_errors.js";

import { User } from "../../domain/user.js";

import type { IUseCase } from "../i_use_case.js";
import type { RegisterUserRequest } from "../models/register_user_request.js";
import type { RegisterUserResponse } from "../models/register_user_response.js";
import type { IUserRepository } from "../ports/i_user_repository.js";
import type { IPasswordHasher } from "../ports/i_password_hasher.js";
import type { ITokenProvider } from "../ports/i_token_provider.js";

/**
 * Application service responsible for registering users.
 */
export class RegisterUserUseCase
  implements IUseCase<RegisterUserRequest, RegisterUserResponse>
{
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenProvider,
    private readonly generateId: () => string,
    private readonly currentDate: () => Date,
  ) {}

  async execute(
    request: RegisterUserRequest,
  ): Promise<RegisterUserResponse> {
    // 1. Normalize user email.
    const email = request.email.trim().toLowerCase();

    // 2. Validate basic input rules.
    if (!email) {
      throw new ValidationError("Email is required");
    }

    if (request.password.length < 8) {
      throw new ValidationError("Password must contain at least 8 characters");
    }

    // 3. Check whether the email is already registered.
    const existingUser = await this.users.findByEmail(email);

    if (existingUser !== null) {
      throw new ConflictError("Email already registered");
    }

    // 4. Hash the password.
    const passwordHash = await this.hasher.hash(request.password);

    // 5. Create the domain object.
    const user = new User(
      this.generateId(),
      email,
      passwordHash,
      this.currentDate(),
    );

    // 6. Persist the user.
    const savedUser = await this.users.save(user);

    // 7. Generate an authentication token.
    const accessToken = this.tokens.sign({
      sub: savedUser.id,
    });

    // 8. Return safe user data.
    return {
      userId: savedUser.id,
      email: savedUser.email,
      accessToken,
    };
  }
}
