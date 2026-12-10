
import { beforeEach, describe, expect, it, vi } from "vitest";

import { User } from "../src/domain/user.js";
import { RegisterUserUseCase } from "../src/application/use_cases/register_user_use_case.js";

import type { RegisterUserRequest } from "../src/application/models/register_user_request.js";
import type { IUserRepository } from "../src/application/ports/i_user_repository.js";
import type { IPasswordHasher } from "../src/application/ports/i_password_hasher.js";
import type {
  ITokenProvider,
  TokenPayload,
} from "../src/application/ports/i_token_provider.js";

describe("RegisterUserUseCase", () => {
  let userRepository: IUserRepository;
  let passwordHasher: IPasswordHasher;
  let tokenProvider: ITokenProvider;
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    // Given: simulated dependencies.
    userRepository = {
      findByEmail: vi.fn(
        async (_email: string): Promise<User | null> => null,
      ),
      save: vi.fn(async (user: User): Promise<User> => user),
    };

    passwordHasher = {
      hash: vi.fn(
        async (plain: string): Promise<string> => `hashed:${plain}`,
      ),
      verify: vi.fn(
        async (plain: string, hashed: string): Promise<boolean> =>
          hashed === `hashed:${plain}`,
      ),
    };

    tokenProvider = {
      sign: vi.fn(
        (_payload: TokenPayload): string => "token-123",
      ),
      verify: vi.fn(
        (_token: string): TokenPayload => ({ sub: "user-001" }),
      ),
    };

    useCase = new RegisterUserUseCase(
      userRepository,
      passwordHasher,
      tokenProvider,
      () => "user-001",
      () => new Date("2026-12-09T12:00:00.000Z"),
    );
  });

  it("should_register_user_when_request_is_valid", async () => {
    // Given
    const request: RegisterUserRequest = {
      email: " PLAYER@EXAMPLE.COM ",
      password: "SecurePass123",
    };

    // When
    const result = await useCase.execute(request);

    // Then
    expect(result.email).toBe("player@example.com");
    expect(result.userId).toBe("user-001");
    expect(result.accessToken).toBe("token-123");

    expect(userRepository.findByEmail)
      .toHaveBeenCalledWith("player@example.com");

    expect(passwordHasher.hash)
      .toHaveBeenCalledWith("SecurePass123");

    expect(userRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "user-001",
        email: "player@example.com",
        passwordHash: "hashed:SecurePass123",
      }),
    );

    expect(tokenProvider.sign)
      .toHaveBeenCalledWith({ sub: "user-001" });

    expect(result).not.toHaveProperty("passwordHash");
  });

  it("should_reject_registration_when_email_already_exists", async () => {
    // Given
    const existingUser = new User(
      "existing-001",
      "player@example.com",
      "existing-hash",
      new Date("2026-01-01T00:00:00.000Z"),
    );

    vi.mocked(userRepository.findByEmail)
      .mockResolvedValue(existingUser);

    const request: RegisterUserRequest = {
      email: "player@example.com",
      password: "SecurePass123",
    };

    // When
    const execution = useCase.execute(request);

    // Then
    await expect(execution)
      .rejects.toThrow("Email already registered");

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
    expect(tokenProvider.sign).not.toHaveBeenCalled();
  });

  it("should_reject_registration_when_password_is_too_short", async () => {
    // Given
    const request: RegisterUserRequest = {
      email: "player@example.com",
      password: "123",
    };

    // When
    const execution = useCase.execute(request);

    // Then
    await expect(execution)
      .rejects.toThrow(
        "Password must contain at least 8 characters",
      );

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
    expect(passwordHasher.hash).not.toHaveBeenCalled();
  });

  it("should_reject_registration_when_email_is_empty", async () => {
    // Given
    const request: RegisterUserRequest = {
      email: "   ",
      password: "SecurePass123",
    };

    // When
    const execution = useCase.execute(request);

    // Then
    await expect(execution)
      .rejects.toThrow("Email is required");

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
    expect(passwordHasher.hash).not.toHaveBeenCalled();
  });
});
