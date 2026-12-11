# HexaBlock Suite — REST API Backend

[![API CI](https://github.com/mela-fg/hexablock-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/mela-fg/hexablock-backend/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js)
![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express)
![License](https://img.shields.io/badge/License-Pending%20Team%20Decision-lightgrey)

**Decoupled REST API managing authentication, player progress, global leaderboards, and generic level definitions across all HexaBlock Suite variants.**

---

## Description

`hexablock-backend` is the standalone Node.js + TypeScript + Express 5 service for **HexaBlock Suite**. It manages user accounts, per-variant progress (`gameId`), global/per-level leaderboards, and dynamic JSON level definitions so new levels can be added for **Hexa Fit** and **Hexa Sort** without shipping a new mobile client binary.

> **Game-Rule Separation:** Game mechanics (hex geometry, line clears, cascades, merges) live exclusively in the Flutter engine (`hexablock-frontend`). The backend treats level definitions as a generic envelope parameterized by `gameId`.

### Technologies
- **Implemented Starter:** Node.js 22.18+, TypeScript (ESM), Express 5, `pnpm`, `helmet`, `cors`, `zod`, `dotenv`, Vitest, Supertest.
- **Authentication:** Prisma 7 + PostgreSQL, Argon2id password hashes, and HS256 JWTs. Swagger / OpenAPI (`/docs`) is planned.

### Current Implementation Status (2026-12-11)
- **Implemented & Verified in CI:** Express app factory ([src/app.ts](src/app.ts)), server entrypoint ([src/server.ts](src/server.ts)), `GET /health` endpoint, Supertest HTTP test ([tests/health.test.ts](tests/health.test.ts)), TypeScript typecheck, build, and GitHub Actions CI.
- **Sprint 1:** Registration and login over HTTP, PostgreSQL user persistence, and reusable Bearer middleware.
- **Next Sprints:** Progress sync, leaderboard submission/queries, generic level CRUD, and Swagger/OpenAPI docs.

---

## Architecture

The backend applies **Clean Architecture** with an **inward-only dependency rule** (`Infrastructure -> Interface Adapters -> Application -> Domain`). Domain entities and application use cases have zero dependencies on Express, Prisma, or HTTP transport.

![Backend Clean Architecture](docs/uml/rendered/backend_clean_capas.svg)

### Layer Breakdown
1. **Layer 1 — Domain (`src/domain/`):** `GameId`, `User`, `ProgressRecord` (`bestScore`, `completedLevels`, `starsByLevel`), `LevelRecord`, and `ScoreRecord`.
2. **Layer 2 — Application (`src/application/`):** Generic `IUseCase<TReq, TRes>`, concrete use cases (`RegisterUserUseCase`, `LoginUseCase`, `GetProgressUseCase`, `UpsertProgressUseCase`, `SubmitScoreUseCase`, `GetLeaderboardUseCase`, `ListLevelsUseCase`, `GetLevelUseCase`, `UpsertLevelUseCase`), and output ports (`IUserRepository`, `IProgressRepository`, `IScoreRepository`, `ILevelRepository`, `IPasswordHasher`, `ITokenProvider`).
3. **Layer 3 — Interface Adapters (`src/adapters/`):** REST controllers, Zod DTO validators, `AuthMiddleware`, and SOLID-based AOP decorators (`LoggingUseCaseDecorator`).
4. **Layer 4 — Frameworks & Infrastructure (`src/infrastructure/`):** `ExpressServer`, `OpenApiDocsRouter`, `Postgres*Repository` (Prisma), `Argon2PasswordHasher`, and `JwtTokenProvider`. Initially, [src/app.ts](src/app.ts) acts as the composition root.

### UML Diagrams (Editable Sources + Rendered SVGs)

| Diagram | Source (`.mmd`) | Rendered SVG |
|---|---|---|
| Backend Clean Architecture Layers | [backend_clean_capas.mmd](docs/uml/backend_clean_capas.mmd) | [backend_clean_capas.svg](docs/uml/rendered/backend_clean_capas.svg) |
| Backend Class & Port Architecture | [backend_rest.mmd](docs/uml/backend_rest.mmd) | [backend_rest.svg](docs/uml/rendered/backend_rest.svg) |
| Client–Server Integration Architecture | [integracion.mmd](docs/uml/integracion.mmd) | [integracion.svg](docs/uml/rendered/integracion.svg) |

![Client-Server Integration](docs/uml/rendered/integracion.svg)

---

## API Endpoints

| Method | Route | Auth | Description | Status |
|---|---|---|---|---|
| `GET` | `/health` | Public | Service health check (`{ success, data, message }`) | **Implemented** |
| `POST` | `/auth/register` | Public | Register a new user account and issue JWT | **Implemented** |
| `POST` | `/auth/login` | Public | Authenticate user and issue JWT | **Implemented** |
| `GET` | `/progress?gameId=...` | JWT | Fetch user progress (`bestScore`, `completedLevels`, `starsByLevel`) | Planned |
| `PUT` | `/progress` | JWT | Sync/upsert user progress scoped by `gameId` | Planned |
| `POST` | `/leaderboard` | JWT | Submit a new score for `gameId` (and optional `levelId`) | Planned |
| `GET` | `/leaderboard?gameId=...&levelId=...` | Public | Query top rankings filtered by `gameId` and optional `levelId` | Planned |
| `GET` | `/levels?gameId=...` | Public | List generic level definitions for a variant | Planned |
| `GET` | `/levels/:id?gameId=...` | Public | Fetch a specific level definition | Planned |
| `POST` / `PUT` | `/levels` | JWT | Create or update a generic level definition without app updates | Planned |
| `GET` | `/docs` | Public | Interactive Swagger / OpenAPI specification | Planned |

---

## Authentication in Postman

Send `Content-Type: application/json` to `POST http://localhost:3000/auth/register`
and then to `POST http://localhost:3000/auth/login` with the same JSON body.

```json
{
  "email": "player@example.com",
  "password": "example-password"
}
```

Registration returns 201 and login returns 200. Both return
`{ "success": true, "data": { "userId": "<uuid>", "email": "player@example.com", "accessToken": "<jwt>" }, "message": "..." }`.
Flutter's gateway can decode the three session fields from `data`. The checked
Flutter sources define the credentials, session and gateway port. An HTTP gateway
implementation is pending. Flutter currently validates nonblank input, while the
server enforces email syntax and an 8-character minimum for registration.

Malformed input returns 400, invalid credentials or Bearer tokens return 401,
duplicate emails return 409, and unexpected failures return 500. These responses
use `success: false` and `data: null`. For future protected routes, send
`Authorization: Bearer <accessToken>`. The middleware assigns the verified JWT
subject to `response.locals.userId`.

The app factory takes ports for the user repository, hasher and token provider.
The server entrypoint supplies Prisma, Argon2id and JWT adapters. Argon2id was
chosen for its memory cost. The server stores its salted hash and preserves the
password exactly as supplied for hash verification. PostgreSQL enforces unique
normalized emails, including concurrent registration attempts.

`backend_rest.mmd` specifies `Argon2PasswordHasher` and `AuthMiddleware.authenticate`,
while a standalone `DtoValidator` and `PrismaDriver` remain abstracted in the UML
(implemented via Zod schemas in `AuthController` and Prisma Client backed by the
PostgreSQL driver adapter). The error middleware handles HTTP error translation.
Upcoming routes, OpenAPI and logging decorators remain planned. Progress, scores
and levels will use the existing `gameId` dimension when their use cases and
repositories are implemented.

---

## Generic Contract & Extensibility

Rather than duplicating tables or endpoints per game (`lines_progress`, `fit_progress`, etc.), the API enforces **`gameId` as a mandatory dimension** and uses a single generic `LevelRecord` schema (`{ gameId, levelId, version, definition }`). Adding a 5th game variant (e.g., `hexa-fill`) requires only registering its `GameId` value—all progress, leaderboard, and level endpoints work automatically.

---

## Design Patterns

| Category | Pattern | Purpose in Backend | Status & Location |
|---|---|---|---|
| **Creational** | **Factory Method** | `createApp()` constructs an isolated, port-testable Express app without binding a TCP socket | **Implemented** ([src/app.ts](src/app.ts)) |
| **Structural** | **Adapter** | Implements application repository/security ports over Prisma, Argon2id, and JWT libraries | Implemented ([backend_rest.mmd](docs/uml/backend_rest.mmd)) |
| **Structural** | **Decorator** | Applies logging, timing, and error reporting over `IUseCase<TReq, TRes>` | **Implemented** ([logging_use_case_decorator.ts](src/adapters/aop/logging_use_case_decorator.ts)) |
| **Behavioral** | **Strategy** | Swaps `IPasswordHasher`, `ITokenProvider`, and repository adapters (e.g., in-memory vs. PostgreSQL) for integration tests | Implemented ([backend_rest.mmd](docs/uml/backend_rest.mmd)) |

---

## SOLID Principles

1. **Single Responsibility Principle (SRP):** HTTP app wiring in [src/app.ts](src/app.ts) is separated from server startup (`src/server.ts`) so integration tests invoke `createApp()` without starting a network listener.
   ```ts
   // src/app.ts — Application factory isolated from port binding
   export function createApp() {
     const app = express();
     app.disable('x-powered-by');
     app.use(helmet());
     app.use(cors());
     app.use(express.json());
     return app;
   }
   ```
2. **Open/Closed Principle (OCP):** New endpoints and cross-cutting use-case decorators implement `IUseCase<TRequest, TResponse>` without modifying existing controllers or domain entities.
3. **Liskov Substitution Principle (LSP):** In-memory test repositories and PostgreSQL/Prisma repositories both satisfy `IProgressRepository`, `IScoreRepository`, `ILevelRepository`, and `IUserRepository` interchangeably.
4. **Interface Segregation Principle (ISP):** Infrastructure capabilities are split into narrow ports (`IUserRepository`, `IProgressRepository`, `IScoreRepository`, `ILevelRepository`, `IPasswordHasher`, `ITokenProvider`) so use cases depend only on the contracts they call.
5. **Dependency Inversion Principle (DIP):** Use cases in `src/application/` depend strictly on interfaces, never on Express `Request`/`Response` or PrismaClient.

---

## Aspect-Oriented Programming (AOP)

Cross-cutting concerns (request tracing, duration metrics, centralized exception translation) are designed using **SOLID Decorators** around `IUseCase<TRequest, TResponse>`:

```ts
// Layer 3 AOP decorator wrapping any backend use case (src/adapters/aop/logging_use_case_decorator.ts)
export class LoggingUseCaseDecorator<TReq, TRes> implements IUseCase<TReq, TRes> {
  constructor(
    private readonly inner: IUseCase<TReq, TRes>,
    private readonly logger: ILogger,
  ) {}

  async execute(request: TReq): Promise<TRes> {
    const startMs = Date.now();
    this.logger.info(`Starting ${this.inner.constructor.name}`);
    try {
      const response = await this.inner.execute(request);
      this.logger.info(`Completed ${this.inner.constructor.name} in ${Date.now() - startMs}ms`);
      return response;
    } catch (error) {
      this.logger.error(`Failed ${this.inner.constructor.name} after ${Date.now() - startMs}ms`, error);
      throw error;
    }
  }
}
```

---

## Getting Started

### Prerequisites
- Node.js `22.18+` on the 22.x line, `24.11+` on the 24.x line, or `26+`
- `pnpm` (`corepack enable`)

### Installation & Local Run
```bash
corepack enable
pnpm install
cp .env.example .env
```

Set `DATABASE_URL` in `.env` to a PostgreSQL database provisioned for this app. Set
`JWT_SECRET` to the output of `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
`JWT_TTL_SECONDS` defaults to 3600. Install generates the Prisma client.

```bash
pnpm exec prisma migrate deploy
pnpm dev
```

Verify the running service at `http://localhost:3000/health`. For production builds:

```bash
pnpm build
pnpm start
```

---

## Running Tests

All tests follow **Given-When-Then** (`// Given` / `// When` / `// Then`), **Test API builders (`[SUT]ApiTest`)**, the **Object Mother** pattern, and the `should_[expected_result]_when_[condition]` naming convention:

```bash
pnpm typecheck
pnpm test
pnpm build
```

The typecheck includes tests. Supertest covers `/health`, registration, login,
error responses and JWT verification with real Argon2id and an in-memory user
repository. The PostgreSQL integration test runs when `AUTH_TEST_DATABASE_URL`
points to a disposable PostgreSQL database where the initial migration has
been deployed. It inserts a test account and checks login through a new client
connection and duplicate-email handling.

---

## AI Usage Documentation

All generative AI tools, prompts, human modifications, and critical evaluation are documented in [AI_USAGE.md](AI_USAGE.md) at the root of this repository.

---

## Contributing

1. Work on short-lived feature branches and open Pull Requests into `main`.
2. Write commit messages in **English** using [Conventional Commits](https://www.conventionalcommits.org):
   - `feat(api): add Express starter, health test and architecture docs`
   - `feat(auth): implement register and login use cases with JWT`
   - `test(progress): verify gameId filtering on GET /progress`
3. Ensure `pnpm typecheck`, `pnpm test`, and `pnpm build` pass before merging, and never commit `.env` files or credentials.

---

## License

Pending team decision (MIT License recommended once confirmed by all team members).
