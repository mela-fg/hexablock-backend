
import { beforeEach, describe, expect, it, vi } from "vitest";

import { User } from "../src/domain/user.js";
import { LoginUseCase } from "../src/application/use_cases/login_use_case.js";

import type { IUserRepository } from "../src/application/ports/i_user_repository.js";
import type { IPasswordHasher } from "../src/application/ports/i_password_hasher.js";
import type {
  ITokenProvider,
  TokenPayload,
} from "../src/application/ports/i_token_provider.js";

describe("LoginUseCase", () => {
  let users: IUserRepository;
  let hasher: IPasswordHasher;
  let tokens: ITokenProvider;
  let useCase: LoginUseCase;

  beforeEach(() => {
    const user = new User(
      "user-001",
      "player@example.com",
      "stored-hash",
      new Date("2026-12-09T00:00:00Z"),
    );

    users = {
      findByEmail: vi.fn(async () => user),
      save: vi.fn(async (savedUser: User) => savedUser),
    };

    hasher = {
      hash: vi.fn(async () => "stored-hash"),
      verify: vi.fn(async () => true),
    };

    tokens = {
      sign: vi.fn(
        (_payload: TokenPayload) => "token-123",
      ),
      verify: vi.fn(
        (_token: string): TokenPayload => ({
          sub: "user-001",
        }),
      ),
    };

    useCase = new LoginUseCase(users, hasher, tokens);
  });

  it("should_login_when_credentials_are_valid", async () => {
    // Given
    const request = {
      email: " PLAYER@EXAMPLE.COM ",
      password: "SecurePass123",
    };

    // When
    const result = await useCase.execute(request);

    // Then
    expect(result.userId).toBe("user-001");
    expect(result.email).toBe("player@example.com");
    expect(result.accessToken).toBe("token-123");

    expect(users.findByEmail)
      .toHaveBeenCalledWith("player@example.com");

    expect(hasher.verify)
      .toHaveBeenCalledWith("SecurePass123", "stored-hash");

    expect(tokens.sign)
      .toHaveBeenCalledWith({ sub: "user-001" });

    expect(result).not.toHaveProperty("passwordHash");
  });

  it("should_reject_login_when_user_does_not_exist", async () => {
    // Given
    vi.mocked(users.findByEmail).mockResolvedValue(null);

    // When
    const execution = useCase.execute({
      email: "unknown@example.com",
      password: "SecurePass123",
    });

    // Then
    await expect(execution)
      .rejects.toThrow("Invalid email or password");

    expect(hasher.verify).not.toHaveBeenCalled();
    expect(tokens.sign).not.toHaveBeenCalled();
  });

  it("should_reject_login_when_password_is_incorrect", async () => {
    // Given
    vi.mocked(hasher.verify).mockResolvedValue(false);

    // When
    const execution = useCase.execute({
      email: "player@example.com",
      password: "WrongPassword",
    });

    // Then
    await expect(execution)
      .rejects.toThrow("Invalid email or password");

    expect(tokens.sign).not.toHaveBeenCalled();
  });

  it("should_reject_login_when_email_is_empty", async () => {
    // Given
    const request = {
      email: "   ",
      password: "SecurePass123",
    };

    // When
    const execution = useCase.execute(request);

    // Then
    await expect(execution)
      .rejects.toThrow("Email is required");

    expect(users.findByEmail).not.toHaveBeenCalled();
  });

  it("should_reject_login_when_password_is_empty", async () => {
    // Given
    const request = {
      email: "player@example.com",
      password: "",
    };

    // When
    const execution = useCase.execute(request);

    // Then
    await expect(execution)
      .rejects.toThrow("Password is required");

    expect(users.findByEmail).not.toHaveBeenCalled();
  });
});
