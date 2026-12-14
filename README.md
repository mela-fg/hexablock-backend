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
- **Runtime and tests:** Node.js 22.18+, TypeScript (ESM), Express 5, `pnpm`, `helmet`, `cors`, `zod`, `dotenv`, Vitest, Supertest.
- **Persistence and authentication:** Prisma 7 with its PostgreSQL driver adapter, Argon2id password hashes, and HS256 JWTs.
- **API reference:** OpenAPI 3.1 JSON and self-hosted Swagger UI.

### Current Implementation Status (2026-12-13)
- **Implemented & Verified in CI:** Express app factory ([src/app.ts](src/app.ts)), server entrypoint ([src/server.ts](src/server.ts)), `GET /health` endpoint, Supertest HTTP test ([tests/unit/health.test.ts](tests/unit/health.test.ts)), TypeScript typecheck, build, and GitHub Actions CI.
- **Sprint 1:** Registration and login over HTTP, PostgreSQL user persistence, and reusable Bearer middleware.
- **Sprint 2:** Authenticated progress sync and PostgreSQL persistence per user and game.
- **Leaderboards:** Authenticated score submission and public rankings by game or level.
- **Levels:** Public generic level reads, internal versioned writes, and idempotent 27-level catalog seeder (15 Hexa Fit + 12 Hexa Sort).
- **API documentation:** interactive Swagger UI and downloadable OpenAPI JSON.
- **Cloud Production Deployment:** Live on Render + Neon PostgreSQL (`https://hexablock-backend-ugom.onrender.com`) with automated Prisma migrations, level seeding, and end-to-end Flutter Android integration.

---

## Architecture

The backend applies **Clean Architecture** with an **inward-only dependency rule** (`Infrastructure -> Interface Adapters -> Application -> Domain`). Domain entities and application use cases have zero dependencies on Express, Prisma, or HTTP transport.

![Backend Clean Architecture](docs/uml/rendered/backend_clean_capas.svg)

### Layer Breakdown
1. **Layer 1 — Domain (`src/domain/`):** `GameId`, `User`, `ProgressRecord` (`bestScore`, `completedLevels`, `starsByLevel`), `LevelRecord`, and `ScoreRecord`.
2. **Layer 2 — Application (`src/application/`):** Generic `IUseCase<TReq, TRes>`, concrete use cases (`RegisterUserUseCase`, `LoginUseCase`, `GetProgressUseCase`, `UpsertProgressUseCase`, `SubmitScoreUseCase`, `GetLeaderboardUseCase`, `ListLevelsUseCase`, `GetLevelUseCase`, `UpsertLevelUseCase`), and output ports (`IUserRepository`, `IProgressRepository`, `IScoreRepository`, `ILevelRepository`, `IPasswordHasher`, `ITokenProvider`).
3. **Layer 3 — Interface Adapters (`src/adapters/`):** REST controllers, Zod DTO validators, `AuthMiddleware`, and SOLID-based AOP decorators (`LoggingUseCaseDecorator`).
4. **Layer 4 — Frameworks & Infrastructure (`src/infrastructure/`):** `server.ts`, `createOpenApiDocsRouter`, `Postgres*Repository` (Prisma), `Argon2PasswordHasher`, and `JwtTokenProvider`. [src/app.ts](src/app.ts) composes the adapters and use cases. [src/server.ts](src/server.ts) starts Express.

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
| `GET` | `/progress?gameId=...` | JWT | Fetch user progress (`bestScore`, `completedLevels`, `starsByLevel`) | **Implemented** |
| `PUT` | `/progress` | JWT | Sync/upsert user progress scoped by `gameId` | **Implemented** |
| `POST` | `/leaderboard` | JWT | Submit a new score for `gameId` (and optional `levelId`) | **Implemented** |
| `GET` | `/leaderboard?gameId=...&levelId=...` | Public | Query top rankings filtered by `gameId` and optional `levelId` | **Implemented** |
| `GET` | `/levels?gameId=...` | Public | List generic level definitions for a variant | **Implemented** |
| `GET` | `/levels/:id?gameId=...` | Public | Fetch a specific level definition | **Implemented** |
| `GET` | `/docs` | Public | Interactive Swagger UI | **Implemented** |
| `GET` | `/openapi.json` | Public | OpenAPI 3.1 specification | **Implemented** |

---

## Interactive API Reference

Open `http://localhost:3000/docs` for Swagger UI or import
`http://localhost:3000/openapi.json` into Postman. Call `POST /auth/login`
or `POST /auth/register`, then paste the returned `accessToken` into Swagger
UI's **Authorize** dialog to exercise protected operations. The UI serves its
assets locally and keeps the token in memory for the page session.

## Authentication in Postman

Send `Content-Type: application/json` to `POST http://localhost:3000/auth/register`.

```json
{
  "email": "player@example.com",
  "username": "Player_01",
  "password": "example-password"
}
```

Registration requires a username with 3 to 20 ASCII letters, digits, or underscores after trimming. The server stores lowercase and returns 409 if the canonical username is taken. Invalid or missing usernames return 400. Email remains unique.

For `POST /auth/login`, send only `email` and `password`. Registration returns 201 and login returns 200. Both return
`{ "success": true, "data": { "userId": "<uuid>", "email": "player@example.com", "username": "player_01", "accessToken": "<jwt>" }, "message": "..." }`.
The Flutter credentials, session and gateway-port contracts were checked during
authentication development, and live end-to-end HTTP integration with the Flutter
Android client against Render and Neon PostgreSQL has been verified. The backend
enforces email syntax and an 8-character minimum for registration.

Malformed input returns 400, invalid credentials or Bearer tokens return 401,
duplicate emails or usernames return 409, and unexpected failures return 500. These responses
use `success: false` and `data: null`. For protected routes, send
`Authorization: Bearer <accessToken>`. The middleware assigns the verified JWT
subject to `response.locals.userId`.

The app factory takes ports for the user repository, hasher and token provider.
The server entrypoint supplies Prisma, Argon2id and JWT adapters. Argon2id was
chosen for its memory cost. The server stores its salted hash and preserves the
password exactly as supplied for hash verification. PostgreSQL enforces unique
normalized emails, including concurrent registration attempts.

Controllers own their Zod schemas, and `errorMiddleware` translates known errors
to the response envelope. Authentication, progress, ranking and level reads use
the logging decorator. The UML models these components along with Prisma Client
and the local documentation router.

---

## Progress in Postman

Use a disposable PostgreSQL database for Sprint 2 verification. Point
`DATABASE_URL` to that database and run `corepack pnpm exec prisma generate`
and `corepack pnpm exec prisma migrate deploy` before starting the app.
The progress migration is pending review for `hexablock_dev`.

Register a player and use the returned `accessToken` as
`Authorization: Bearer <accessToken>` for both progress requests.

1. Send `GET http://localhost:3000/progress?gameId=hexa-lines`. A player
   with no saved progress receives 200 with `success: true` and `data: null`.
2. Send `PUT http://localhost:3000/progress` with `Content-Type: application/json`
   and the payload below. The response returns 200 and the saved record in
   `data`, including the authenticated `userId` and server-generated `updatedAt`.
3. Repeat the update with a lower score or fewer stars, then send the GET
   again. The server preserves the highest score, completed levels and the
   highest star count per level. Another player or game has its own record.

```json
{
  "gameId": "hexa-lines",
  "bestScore": 120,
  "completedLevels": ["level-1"],
  "starsByLevel": { "level-1": 3 }
}
```

The controller validates the payload with Zod and takes the identity from the
verified JWT. Client-provided `userId` and `updatedAt` fields are ignored.
Invalid data returns 400 and missing or invalid tokens return 401.

PostgreSQL uses a composite primary key `(userId, gameId)` and a foreign key to
`User`. Each write reads, merges and stores the progress inside a serializable
transaction. Serialization conflicts and competing inserts retry the whole
transaction up to four times. The domain defines the merge rules.

---

## Leaderboards in Postman

Use a disposable PostgreSQL database for verification. With `DATABASE_URL`
pointing to that database, run `corepack pnpm exec prisma generate`,
`corepack pnpm exec prisma migrate deploy` and `corepack pnpm dev`.
The leaderboard migration is pending review for `hexablock_dev`.

1. Register or log in and send `POST http://localhost:3000/leaderboard` with
   `Authorization: Bearer <accessToken>` and `Content-Type: application/json`.
2. Send `GET http://localhost:3000/leaderboard?gameId=hexa-lines` without a token.
   Add `&levelId=level-1` to request scores for that exact level.

```json
{
  "gameId": "hexa-lines",
  "levelId": "level-1",
  "score": 120
}
```

POST returns 201 with the score in `data`. The verified JWT supplies `userId`.
The server generates the UUID and timestamp. Omit `levelId` for a score without
a level. The response represents an absent level as `null`.

GET returns 200 with up to 100 score records in `data`, including an empty
array when no scores match. Each ranking entry adds the current username via the
score-to-user relation. The response retains the user ID for identity and exposes
neither email nor password hash. Score submission responses keep their existing
shape. A game-wide ranking includes level-specific and
level-free scores. Each submission adds one entry. Scores sort descending,
then by earliest `achievedAt`, then by ascending UUID. PostgreSQL indexes
support both ranking queries. Invalid payloads or query parameters return 400.
POST returns 401 for a missing or invalid Bearer token.

The server receives scores reported by the client. It validates the input
and authenticates the submitting player. Cryptographic verification of
gameplay has yet to be implemented.

---

## Level Definitions for Flutter

Both level reads are public. Use the same `gameId` for the list and item lookup.

| Request | Success response | Other responses |
|---|---|---|
| `GET /levels?gameId=hexa-fit` | 200 with an array of level records ordered by `levelId`. An empty catalog returns `[]`. | 400 for a missing or invalid game |
| `GET /levels/:id?gameId=hexa-fit` | 200 with one level record. URL-encode the level ID. | 400 for invalid input, 404 for an unknown level in that game |

The response uses `{ success, data, message }`. Error responses contain
`success: false` and `data: null`. Each successful record carries
`{ gameId, levelId, version, definition }`. The supported game IDs are
`hexa-lines`, `hexa-fit`, `hexa-sort` and `hexa-merge`. The positive integer
`version` distinguishes revisions of the same game and level. Flutter can use
that pair as the cache key and refresh a cached definition when its version is
older. The `definition` field is a JSON object with variant-specific fields.
The backend preserves its nested JSON and Flutter interprets it using the
corresponding game engine. The migration creates the catalog without seed data.

Level writes are internal through `UpsertLevelUseCase`. Publishing a level
requires a trusted entry point because the project has no administrator
authorization. Express exposes only the two GET routes. PostgreSQL inserts a
new key or atomically replaces its definition when the submitted version is
strictly greater. Equal and older versions raise `LevelVersionConflictError`.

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
pnpm seed:levels
pnpm dev
```

`pnpm seed:levels` idempotently seeds all 15 **Hexa Fit** and 12 **Hexa Sort** level definitions from [prisma/seed_levels_catalog.json](prisma/seed_levels_catalog.json) via `UpsertLevelUseCase` (skipping levels already at the same or newer version).

Verify the running service at `http://localhost:3000/health`. The incremental
migrations create users, per-player progress, scores, and an initially empty
level catalog, in that order. Use a fresh isolated PostgreSQL database for
integration tests.

### Cloud Deployment (Render + Neon PostgreSQL)
A ready-to-use Render Blueprint is provided in [render.yaml](render.yaml) (pinning `NODE_VERSION: "22.18.0"` and using `pnpm install --frozen-lockfile --prod=false` so `typescript`, `prisma`, and `tsx` remain available during build, migration, and seeding):
1. Create a free PostgreSQL database on [Neon](https://neon.tech) and copy its **direct** (non-`-pooler`) SSL connection string (`DATABASE_URL`).
2. Connect the `hexablock-backend` repository on [Render](https://render.com) as a Blueprint (auto-deploys on `main`).
3. Set `DATABASE_URL` in Render's environment variables (`JWT_SECRET` is auto-generated).
4. On boot, Render runs `pnpm exec prisma migrate deploy && pnpm seed:levels && pnpm start`.
5. **Live Production Service:** `https://hexablock-backend-ugom.onrender.com`
   - Health check: `https://hexablock-backend-ugom.onrender.com/health`
   - Swagger UI: `https://hexablock-backend-ugom.onrender.com/docs`
   - Seeded levels: `https://hexablock-backend-ugom.onrender.com/levels?gameId=hexa-fit` (15) & `hexa-sort` (12)
6. `hexablock-frontend` now defaults to `https://hexablock-backend-ugom.onrender.com` (and can still be overridden with `--dart-define=HEXABLOCK_API_BASE_URL=...`).

For production builds:

```bash
pnpm build
pnpm start
```

---

### FR-054 Migration

The pending additive migration assigns existing users a deterministic username made of `u` and a 16-digit hexadecimal ordinal ordered by UUID. UUIDs, emails, credentials, and player data are preserved. The migration then enforces a non-null canonical format and a unique index. There is no default for future registrations.

Coordinate the migration, backend deployment, and client rollout because registration now requires `username`. The migration takes a table lock and rewrites existing user rows, so review timing on a representative copy. Migrations, 27-level seeding, and live Flutter registration/session integration against Render and Neon PostgreSQL have since been deployed and verified.

## Running Tests

All tests follow **Given-When-Then** (`// Given` / `// When` / `// Then`), **Test API builders (`[SUT]ApiTest`)**, the **Object Mother** pattern, and the `should_[expected_result]_when_[condition]` naming convention:

```bash
corepack pnpm typecheck
corepack pnpm test:unit
corepack pnpm test:integration
corepack pnpm test
corepack pnpm build
```

The typecheck includes tests. Suites are separated into fast isolated unit suites (`tests/unit/`) and shared-dependency integration suites (`tests/integration/`). Supertest covers health, authentication, progress, rankings, levels, and the Swagger/OpenAPI routes. Authentication HTTP unit tests use deterministic in-memory fakes (`FakePasswordHasher`, `InMemoryUserRepository`) and JWTs, while `Argon2PasswordHasher` is verified in its own dedicated unit suite. The PostgreSQL integration test runs when `AUTH_TEST_DATABASE_URL`
points to a disposable PostgreSQL database where the initial migration has
been deployed. It inserts a test account and checks login through a new client
connection and duplicate-email handling.

The progress PostgreSQL integration test uses `PROGRESS_TEST_DATABASE_URL`.
Point it to an isolated database named `hexablock_progress_test` where all
migrations have been deployed. The test creates its own account, then uses two
independent Prisma clients to submit competing inserts and updates over HTTP.
The leaderboard integration test uses `LEADERBOARD_TEST_DATABASE_URL` pointing
to the same disposable database name. It submits a score and reads both ranking
scopes through a separate Prisma client. It checks the result cap and both tie
breakers. The level integration test uses `LEVEL_TEST_DATABASE_URL` with the
same isolated database name and verifies JSON persistence, variant isolation and
competing version updates over separate connections. Provision a fresh database
for a repeatable run.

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
