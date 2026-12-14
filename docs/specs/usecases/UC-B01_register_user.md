# UC-B01 — Register User Account

- **ID:** `UC-B01`
- **HTTP Endpoint:** `POST /auth/register` *(Public)*
- **Linked Requirements:** `FR-045`, `FR-054`, `NFR-004`, `NFR-007`, `NFR-010`
- **Primary Entities:** `RegisterUserUseCase`, `AuthController`, `User`, `RegisterUserRequest`, `AuthResponse`, `IUserRepository`, `IPasswordHasher`, `ITokenProvider`, `LoggingUseCaseDecorator`
- **Actor:** Unauthenticated Player Client

## Preconditions
- `IUserRepository`, `IPasswordHasher` (`Argon2PasswordHasher`), and `ITokenProvider` (`JwtTokenProvider`) are wired in `createApp()`.

## Main Success Flow
1. The client sends `POST /auth/register` with JSON `{ "email": "...", "password": "...", "username": "..." }`.
2. `AuthController` validates the body with Zod (`email` trimmed/lowercased valid format; `username` required and normalized; `password` length `8..1024`).
3. `LoggingUseCaseDecorator` logs start/completion latency around `RegisterUserUseCase.execute(request)`.
4. `RegisterUserUseCase` normalizes `email = request.email.trim().toLowerCase()`, enforces non-empty `email` and `password.length >= 8`, and checks `users.findByEmail(email)` and `users.findByUsername(username)`.
5. Confirming no existing account, the use case hashes `request.password` with Argon2id (`hasher.hash`), constructs `new User(uuid, email, username, passwordHash, now)`, and persists it via `users.save(user)`.
6. The use case signs a JWT Bearer token (`tokens.sign({ sub: savedUser.id })`) and returns `AuthResponse(userId, email, username, accessToken)`.
7. `AuthController` responds `201 Created` with `{ success: true, data: { userId, email, username, accessToken }, message: "User registered successfully" }`.

## Alternative Flows
- None.

## Error Handling
- **E1 (Invalid Payload / Short Password — `400`):** Malformed JSON, invalid email format, missing or invalid username, or `password.length < 8` throws `ValidationError`, mapped by `errorMiddleware` to `400 Bad Request` (`{ success: false, data: null, message }`).
- **E2 (Duplicate Email — `409`):** Existing email throws `ConflictError("Email already registered")`, mapped to `409 Conflict`.

- **E3 (Duplicate Username):** An existing canonical username or a concurrent unique-index violation returns `409 Conflict` with `Username already registered`. The database also enforces email uniqueness.

## Postconditions
- A new `User` row is stored with an Argon2id `passwordHash` (plaintext password is never persisted or returned).
- The returned `accessToken` authenticates protected routes (`/progress`, `POST /leaderboard`).

## Business Rules
- Emails are normalized (`trim().toLowerCase()`) prior to uniqueness lookup and storage.
- Trim username whitespace, require 3 to 20 ASCII letters, digits or underscores, and store lowercase. PostgreSQL enforces a unique canonical username.
- Minimum password length is **8 characters** (mirrored by frontend `UC-051`).

## Verification Criteria
- `tests/unit/register_user_use_case.test.ts`, `tests/unit/auth_http.test.ts`, `tests/unit/argon2_password_hasher.test.ts`, `tests/integration/auth_postgres.test.ts`.
