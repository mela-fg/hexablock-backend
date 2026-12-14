# UC-B02 — Authenticate User (Login)

- **ID:** `UC-B02`
- **HTTP Endpoint:** `POST /auth/login` *(Public)*
- **Linked Requirements:** `FR-046`, `FR-054`, `NFR-004`, `NFR-007`, `NFR-010`
- **Primary Entities:** `LoginUseCase`, `AuthController`, `AuthMiddleware`, `User`, `AuthRequest`, `AuthResponse`, `IUserRepository`, `IPasswordHasher`, `ITokenProvider`
- **Actor:** Registered Player Client

## Preconditions
- `IUserRepository`, `IPasswordHasher`, and `ITokenProvider` are configured.

## Main Success Flow
1. The client sends `POST /auth/login` with JSON `{ "email": "...", "password": "..." }`.
2. `AuthController` validates the body with Zod (`email` valid format; `password` length `1..1024`).
3. `LoginUseCase.execute(request)` (wrapped in `LoggingUseCaseDecorator`) normalizes `email = request.email.trim().toLowerCase()` and queries `users.findByEmail(email)`.
4. When the user exists, the use case verifies `hasher.verify(request.password, user.passwordHash)`.
5. On valid credentials, the use case signs a JWT (`tokens.sign({ sub: user.id })`) and returns `{ userId, email, username, accessToken }`.
6. `AuthController` responds `200 OK` with `{ success: true, data: result, message: "Login successful" }`.

## Alternative Flows
- **A1 (Subsequent Protected Request):** When the client passes `Authorization: Bearer <accessToken>` to a protected endpoint, `AuthMiddleware.authenticate` verifies the JWT via `tokens.verify(token)` and attaches `response.locals.userId = payload.sub`.

## Error Handling
- **E1 (Invalid Input — `400`):** Invalid JSON or blank/malformed email/password throws `ValidationError` → `400 Bad Request`.
- **E2 (Unknown Email or Wrong Password — `401`):** Both cases throw identical `AuthenticationError("Invalid email or password")` → `401 Unauthorized` (preventing account enumeration).
- **E3 (Missing/Expired Bearer Token — `401`):** Missing, malformed, or invalid JWT on protected routes throws `AuthenticationError` → `401 Unauthorized`.

## Postconditions
- No server-side session state is mutated; stateless JWT authentication is established.

## Business Rules
- Error messages on `401` must never distinguish "email not found" from "wrong password".

## Verification Criteria
- `tests/unit/login_use_case.test.ts`, `tests/unit/auth_http.test.ts`, `tests/unit/argon2_password_hasher.test.ts`.
