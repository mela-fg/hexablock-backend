
import type { Request, Response } from "express";
import { z } from "zod";

import { ValidationError } from "../../application/auth_errors.js";

import type { IUseCase } from "../../application/i_use_case.js";

import type { RegisterUserRequest } from "../../application/models/register_user_request.js";
import type { RegisterUserResponse } from "../../application/models/register_user_response.js";
import type { LoginRequest } from "../../application/models/login_request.js";
import type { AuthResponse } from "../../application/models/auth_response.js";

// HTTP input validation.
const emailSchema = z.string()
  .trim()
  .toLowerCase()
  .pipe(z.email());

const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(1024),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(1024),
});

/**
 * HTTP adapter for authentication.
 *
 * Delegates business operations to application use cases.
 */
export class AuthController {
  constructor(
    private readonly registerUser: IUseCase<
      RegisterUserRequest,
      RegisterUserResponse
    >,
    private readonly loginUser: IUseCase<
      LoginRequest,
      AuthResponse
    >,
  ) {}

  // POST /auth/register
  register = async (
    request: Request,
    response: Response,
  ): Promise<void> => {
    const parsed = registerSchema.safeParse(request.body);

    if (!parsed.success) {
      throw new ValidationError("Invalid registration data");
    }

    const result = await this.registerUser.execute(parsed.data);

    response.status(201).json({
      success: true,
      data: result,
      message: "User registered successfully",
    });
  };

  // POST /auth/login
  login = async (
    request: Request,
    response: Response,
  ): Promise<void> => {
    const parsed = loginSchema.safeParse(request.body);

    if (!parsed.success) {
      throw new ValidationError("Invalid login data");
    }

    const result = await this.loginUser.execute(parsed.data);

    response.status(200).json({
      success: true,
      data: result,
      message: "Login successful",
    });
  };
}
