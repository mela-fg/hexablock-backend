# HexaBlock Suite — REST API Backend

[![API CI](https://github.com/mela-fg/hexablock-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/mela-fg/hexablock-backend/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js)
![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express)
![License](https://img.shields.io/badge/License-Pending%20Team%20Decision-lightgrey)

**Decoupled REST API managing authentication, player progress, global leaderboards, and generic level definitions across all HexaBlock Suite variants.**

---

Companion repository: [HexaBlock frontend](https://github.com/mela-fg/hexablock-frontend).

## Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [API Endpoints](#api-endpoints)
- [Interactive API Reference](#interactive-api-reference)
- [Authentication in Postman](#authentication-in-postman)
- [Progress in Postman](#progress-in-postman)
- [Leaderboards in Postman](#leaderboards-in-postman)
- [Level Definitions for Flutter](#level-definitions-for-flutter)
- [Design Patterns](#design-patterns)
- [SOLID Principles](#solid-principles)
- [Aspect-Oriented Programming (AOP)](#aspect-oriented-programming-aop)
- [PostgreSQL Relational Model](#postgresql-relational-model)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Testing](#testing)
- [AI Usage Documentation](#ai-usage-documentation)
- [Contributing](#contributing)
- [License](#license)

## Overview

`hexablock-backend` is the standalone Node.js + TypeScript + Express 5 service for **HexaBlock Suite**. It manages user accounts, per-variant progress (`gameId`), global/per-level leaderboards, and dynamic JSON level definitions so new levels can be added for **Hexa Fit** and **Hexa Sort** without shipping a new mobile client binary.

> **Game-Rule Separation:** Game mechanics (hex geometry, line clears, cascades, merges) live exclusively in the Flutter engine (`hexablock-frontend`). The backend treats level definitions as a generic envelope parameterized by `gameId`.

### Technologies
- **Runtime and tests:** Node.js (see prerequisites), TypeScript 6 (ESM), Express 5, `pnpm`, `helmet`, `cors`, `zod`, `dotenv`, Vitest, Supertest.
- **Persistence and authentication:** Prisma 7 with its PostgreSQL driver adapter, Argon2id password hashes, and HS256 JWTs.
- **API reference:** OpenAPI 3.1 JSON and self-hosted Swagger UI.

### Features

- Account registration with a required, unique username (FR-054), email/password login, and Bearer JWT authentication.
- Authenticated progress sync per user and game, with a monotonic merge of scores, completed levels, and stars.
- Authenticated score submission and public game or level rankings with player usernames.
- Public reads for generic, versioned level definitions and an internal write use case.
- Interactive Swagger UI and OpenAPI JSON.
- Render deployment backed by Neon PostgreSQL, with automated migrations and a 27-level seed catalog.

See the [requirements catalog](docs/specs/requirements_catalog.md) and [entity model](docs/specs/entity_model.md) for the application contracts.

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
The Flutter client sends the same registration fields and reads the returned username on registration and login. The backend enforces email syntax and an 8-character minimum for registration. See the deployment entry in [AI_USAGE.md](AI_USAGE.md) for the earlier end-to-end Android verification.

Malformed input returns 400, invalid credentials or Bearer tokens return 401,
duplicate emails or usernames return 409, and unexpected failures return 500. These responses
use `success: false` and `data: null`. For protected routes, send
`Authorization: Bearer <accessToken>`. The middleware assigns the verified JWT
subject to `response.locals.userId`.

The app factory takes ports for the user repository, hasher and token provider.
The server entrypoint supplies Prisma, Argon2id and JWT adapters. Argon2id was
chosen for its memory cost. The server stores its salted hash and preserves the
password exactly as supplied for hash verification. PostgreSQL enforces unique normalized emails and usernames, including concurrent registration attempts.

Controllers own their Zod schemas, and `errorMiddleware` translates known errors
to the response envelope. Authentication, progress, ranking and level reads use
the logging decorator. The UML models these components along with Prisma Client
and the local documentation router.

---

## Progress in Postman

Start the API against a disposable database prepared in [Getting Started](#getting-started).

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

Start the API against a disposable database prepared in [Getting Started](#getting-started).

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
`version` distinguishes revisions of the same game and level. At startup, Flutter refreshes the Hexa Fit and Hexa Sort catalogs in the background. It persists new level IDs and newer definitions per game, retains its cache when offline or when the API returns an empty catalog, and falls back to bundled levels when no cached catalog is available. The `definition` field is a JSON object with variant-specific fields.
The backend preserves its nested JSON and Flutter interprets it using the
corresponding game engine. Migrations create the catalog empty. The optional seed command loads the bundled Fit and Sort catalogs.

Level writes are internal through `UpsertLevelUseCase`. Publishing a level
requires a trusted entry point because the project has no administrator
authorization. Express exposes only the two GET routes. PostgreSQL inserts a
new key or atomically replaces its definition when the submitted version is
strictly greater. Equal and older versions raise `LevelVersionConflictError`.

---

## Design Patterns

| Category | Pattern | Purpose in Backend | Status & Location |
|---|---|---|---|
| **Structural** | **Adapter** | Implements application repository/security ports over Prisma, Argon2id, and JWT libraries | Implemented ([backend_rest.mmd](docs/uml/backend_rest.mmd)) |
| **Structural** | **Decorator** | Applies logging, timing, and error reporting over `IUseCase<TReq, TRes>` | **Implemented** ([logging_use_case_decorator.ts](src/adapters/aop/logging_use_case_decorator.ts)) |

---

[createApp()](src/app.ts) is a standalone factory function and the composition root. GoF Factory Method requires a creator that delegates product creation to subclasses. Repository and security adapters are supplied through dependency injection.

## SOLID Principles

1. **Single Responsibility Principle (SRP):** HTTP app wiring in [src/app.ts](src/app.ts) is separated from server startup (`src/server.ts`) so integration tests invoke `createApp()` without starting a network listener.
   ```ts
   // Simplified sketch of app construction without port binding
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

The logging decorator wraps `IUseCase<TRequest, TResponse>` to log execution, duration, and failures. HTTP error middleware translates failures into the response envelope. This simplified example illustrates the decorator:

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

## PostgreSQL Relational Model

The [Prisma schema](prisma/schema.prisma) defines four application tables. Prisma manages its own migration history separately.

```mermaid
erDiagram
    User ||--o{ PlayerProgress : owns
    User ||--o{ PlayerScore : submits
    User {
        uuid id PK
        string email UK
        string username UK
    }
    PlayerProgress {
        uuid userId PK, FK
        string gameId PK
    }
    PlayerScore {
        uuid id PK
        uuid userId FK
        string gameId
        string levelId
    }
    GameLevel {
        string gameId PK
        string levelId PK
        bigint version
        jsonb definition
    }
```

| Table | Keys and references | Stored data |
|---|---|---|
| `User` | UUID `id` primary key, unique `email` and `username` | Account credentials as `passwordHash`, plus `createdAt` |
| `PlayerProgress` | Composite primary key `(userId, gameId)`, `userId` references `User.id` | `bestScore` (bigint), `completedLevels` (text array), `starsByLevel` (JSONB), `updatedAt` |
| `PlayerScore` | UUID `id` primary key, `userId` references `User.id` | `gameId`, optional `levelId`, `score` (bigint), `achievedAt` |
| `GameLevel` | Composite primary key `(gameId, levelId)` | `version` (bigint), `definition` (JSONB) |

Both user foreign keys restrict deletes and cascade updates. Ranking indexes cover game and game-plus-level scopes. A score's optional `levelId` is a filter value with no foreign key to `GameLevel`. Rankings join `User` for the username.

## Getting Started

### Prerequisites

- Node.js 22.18+ on 22.x, 24.11+ on 24.x, or 26+.
- Corepack and the pnpm version pinned by [package.json](package.json).
- A PostgreSQL database provisioned for the API.

### Installation and Local Run

```bash
corepack pnpm install --frozen-lockfile
cp .env.example .env
```

In PowerShell use `Copy-Item .env.example .env`. Set `DATABASE_URL` in `.env` and generate a secret for `JWT_SECRET` using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. The local defaults are port 3000 and a JWT lifetime of 3600 seconds. Installation generates the Prisma client.

For a newly provisioned local database, apply the migrations, optionally seed levels, and start the API.

```bash
corepack pnpm exec prisma migrate deploy
corepack pnpm seed:levels
corepack pnpm dev
```

The seed loads 15 Hexa Fit and 12 Hexa Sort definitions from [the seed catalog](prisma/seed_levels_catalog.json) through `UpsertLevelUseCase`, skipping equal and newer versions already stored. Check `http://localhost:3000/health` and `http://localhost:3000/docs`.

### Migration History and FR-054

The [migration history](prisma/migrations) contains five incremental migrations. The first four create users, progress, scores, and levels in that order. The [FR-054 migration](prisma/migrations/20261213000000_add_unique_username/migration.sql) backfills existing users with usernames made of `u` and a 16-digit hexadecimal ordinal ordered by UUID. It preserves UUIDs, emails, password hashes, and player relationships. PostgreSQL then enforces required lowercase usernames matching `^[a-z0-9_]{3,20}$` and uniqueness. New registrations supply their own username.

The team reported applying the baseline migrations and later FR-054 to its local development database. Each new environment tracks its own migration state. Coordinate client rollout with the migration and API update because registration requires the new field. Plan for a lock on the user table while existing rows are backfilled.

## Deployment

The Flutter client defaults to the [production API on Render](https://hexablock-backend-ugom.onrender.com), backed by [Neon PostgreSQL](https://neon.tech). Production references:

- [Health check](https://hexablock-backend-ugom.onrender.com/health)
- [Swagger UI](https://hexablock-backend-ugom.onrender.com/docs)
- [OpenAPI JSON](https://hexablock-backend-ugom.onrender.com/openapi.json)
- Seeded level catalogs for [Hexa Fit](https://hexablock-backend-ugom.onrender.com/levels?gameId=hexa-fit) and [Hexa Sort](https://hexablock-backend-ugom.onrender.com/levels?gameId=hexa-sort)

To provision another service, use [render.yaml](render.yaml) as a Blueprint on [Render](https://render.com) and supply the direct (non-pooler) Neon SSL connection string as `DATABASE_URL`. The Blueprint pins Node.js 22.18.0, generates `JWT_SECRET`, and configures `/health` as the health check. The build installs pinned dependencies with `--prod=false` so TypeScript, Prisma, and tsx are available for compilation, migration, and seeding. Startup runs `pnpm exec prisma migrate deploy && pnpm seed:levels && pnpm start`.

Override the API URL from the Flutter repository when testing another environment:

```bash
flutter run --dart-define=HEXABLOCK_API_BASE_URL=https://your-service.onrender.com
```

To run the compiled server locally against a prepared database:

```bash
corepack pnpm build
corepack pnpm start
```

## Testing

All tests follow **Given-When-Then** (`// Given` / `// When` / `// Then`), **Test API builders (`[SUT]ApiTest`)**, the **Object Mother** pattern, and the `should_[expected_result]_when_[condition]` naming convention:

```bash
node .agents/scripts/check_guardrails.mjs
corepack pnpm typecheck
corepack pnpm test:unit
corepack pnpm test:integration
corepack pnpm test
corepack pnpm build
```

The typecheck includes tests. Unit suites in `tests/unit/` include isolated use cases, adapters, and Supertest coverage for health, authentication, progress, rankings, levels, and Swagger/OpenAPI. Authentication HTTP tests use deterministic in-memory fakes. Argon2id has a dedicated test suite.

For PostgreSQL integration, provision disposable databases, apply **all five migrations** to each, and export the corresponding URLs in the test process environment.

| Environment variable | Integration coverage |
|---|---|
| `AUTH_TEST_DATABASE_URL` | Registration, login across connections, and duplicate account fields |
| `PROGRESS_TEST_DATABASE_URL` | Concurrent inserts and updates over independent Prisma connections |
| `LEADERBOARD_TEST_DATABASE_URL` | Ranking scopes, result cap, and tie breakers |
| `LEVEL_TEST_DATABASE_URL` | JSON persistence, game isolation, and competing version updates |

Progress, leaderboard, and level integrations require the database name `hexablock_progress_test`. Use an isolated PostgreSQL instance or isolated databases on separate test instances when reusing that name. Suites with unset URLs are skipped. Keep integration tests away from persistent development or deployed databases.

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

Pending team decision.
