# Requirements Catalog — HexaBlock Suite (Backend REST API)

> **Scope:** Decoupled Node.js / TypeScript REST API & PostgreSQL persistence service (`hexablock-backend`).
> **Companion Catalog:** Mobile client & generic puzzle engine requirements (`FR-001`–`FR-044`, `FR-051`, `NFR-001`–`NFR-009`) live in `hexablock-frontend/docs/specs/requirements_catalog.md`.
> **SSOT Traceability Convention:** `FR-###` / `NFR-###` / `C-###` → `docs/specs/usecases/UC-###.md` *(planned)* → `docs/specs/entity_model.md` *(planned)* & `docs/uml/*.mmd` → `src/` → `tests/`.

---

## 1. Functional Requirements (FR)

### 1.1 Backend REST API (Auth, Progress, Leaderboards, Levels & Health)

| ID | Category | Requirement Description | Priority | Status | Traceability (UC / Code) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-045** | Backend / Auth | The backend shall allow user registration with hashed password persistence (`POST /auth/register`). | Mandatory | Implemented | `UC-B01` · `RegisterUserUseCase`, `AuthController`, `Argon2PasswordHasher`, `PostgresUserRepository` |
| **FR-046** | Backend / Auth | The backend shall allow user login (`POST /auth/login`) and authenticate protected requests using JWT Bearer tokens. | Mandatory | Implemented | `UC-B02` · `LoginUseCase`, `AuthController`, `JwtTokenProvider`, `authMiddleware` |
| **FR-047** | Backend / Sync | The backend shall retrieve and synchronize user progress (`bestScore`, `completedLevels`, `starsByLevel`) per variant using `gameId` as a mandatory dimension (`GET /progress`, `PUT /progress`). | Mandatory | Implemented | `UC-B03` · `GetProgressUseCase`, `UpsertProgressUseCase`, `ProgressController`, `PostgresProgressRepository` |
| **FR-048** | Backend / Social | The backend shall provide a global leaderboard (`GET /leaderboard`) and score submission (`POST /leaderboard`) filtered by `gameId` and, for level-based variants, by `levelId`. | Mandatory | Implemented | `UC-B04` · `GetLeaderboardUseCase`, `SubmitScoreUseCase`, `RankingController`, `PostgresScoreRepository` |
| **FR-049** | Backend / Content | The backend shall serve level definitions for level-based variants (Hexa Fit, Hexa Sort, and future variants) using a unified generic `LevelRecord` schema (`GET /levels?gameId=...`, `GET /levels/:id`). | Mandatory | Implemented | `UC-B05` · `ListLevelsUseCase`, `GetLevelUseCase`, `LevelController`, `PostgresLevelRepository` |
| **FR-050** | Backend / Content | The backend shall allow creating and updating level definitions (`UpsertLevelUseCase` with monotonic `version` enforcement, unexposed to public player JWTs) without requiring a new release of the mobile application. | Mandatory | Implemented | `UC-B06` · `UpsertLevelUseCase`, `PostgresLevelRepository.upsert` |
| **FR-052** | Backend / Ops | The backend shall expose a public health check endpoint (`GET /health`) returning service readiness status. | Mandatory | Implemented | `UC-B07` · `src/app.ts`, `tests/unit/health.test.ts` |
| **FR-054** | Backend / Auth | Registration requires a unique username, trimmed and normalized to lowercase, with 3 to 20 ASCII letters, digits, or underscores. Invalid input returns 400; a duplicate returns 409. Registration and login return the username, and login uses email and password. Public leaderboard entries include the current username, alongside the player ID for identity. | Mandatory | Implemented locally | `UC-B01` / `UC-B02` / `UC-B04` / `RegisterUserUseCase` / `PostgresUserRepository` |

---

## 2. Non-Functional Requirements (NFR)

| ID | Quality Attribute | Requirement Description | Status | Verification Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-002** | **Maintainability (SOLID & GoF)** | The backend must adhere to SOLID principles and GoF patterns (Repository/Adapter, Decorator for AOP, Factory/DI composition root in `src/app.ts`). | Implemented | `pnpm typecheck`, `pnpm build`, `docs/uml/backend_rest.mmd`, and code review. |
| **NFR-003** | **Architectural Integrity (Clean Architecture)** | The backend must follow 4-layer Clean Architecture (`Infrastructure -> Adapters -> Application -> Domain`). `src/domain/` and `src/application/` must have zero imports from Express or Prisma. | Implemented | Import boundary checks, isolated use-case unit tests, and `docs/uml/backend_clean_capas.mmd`. |
| **NFR-004** | **Modularity (SOLID AOP)** | Cross-cutting logging/tracing concerns must be decoupled from use-case business logic via SOLID Decorators implementing `IUseCase<TReq, TRes>` (`LoggingUseCaseDecorator`). | Implemented | `tests/unit/logging_use_case_decorator.test.ts` and `src/adapters/aop/logging_use_case_decorator.ts`. |
| **NFR-006** | **Automated Test Coverage & Quality** | All unit and integration tests (Vitest + Supertest + Postgres/in-memory repositories) must follow **Given-When-Then** (`// Given`, `// When`, `// Then`), encapsulate test logic in **Test APIs** (`[SUT]ApiTest` with `given_*`, `when_*`, `then_*`), use **Object Mother** (`tests/mothers/`), and match `should_[expected_result]_when_[condition]`. | Implemented | GitHub Actions CI (`pnpm typecheck`, `pnpm test`, `pnpm build`). |
| **NFR-007** | **Security** | Protected endpoints (progress sync, score submission, level management) must be secured via JWT Bearer auth (`authMiddleware`), passwords must be hashed with Argon2 (`@node-rs/argon2`), HTTP headers hardened with `helmet` + `cors`, and secrets never committed to Git. | Implemented | HTTP & security unit tests verifying `401`/`403` on unauthorized requests and Argon2id hashing (`tests/unit/auth_http.test.ts`, `tests/unit/argon2_password_hasher.test.ts`, `tests/unit/progress_http.test.ts`, `tests/unit/ranking_http.test.ts`). |
| **NFR-008** | **Content Scalability & Configurability** | Level definitions must be stored using a variant-agnostic `LevelRecord` envelope with a JSON `definition` payload so new levels or a 5th game variant require zero database schema migrations. | Implemented | `prisma/schema.prisma`, `tests/unit/levels_http.test.ts`, `tests/integration/levels_postgres.test.ts`. |
| **NFR-010** | **API Documentation & Error Handling** | The REST API must provide standardized JSON envelopes (`{ success, data, message }`), consistent HTTP error handling (`errorMiddleware` + Zod validation for `400`, `401`, `404`, `409`, `500`), and interactive OpenAPI/Swagger documentation at `/docs`. | Implemented | `tests/unit/openapi_spec.test.ts`, `tests/integration/openapi_docs.test.ts`, and accessing `/docs` + `/openapi.json`. |

---

## 3. Technical & Process Constraints (C)

| ID | Type | Constraint Description |
| :--- | :--- | :--- |
| **C-003** | **Repository Structure** | Independent GitHub repository (`hexablock-backend`) decoupled from the Flutter client (`hexablock-frontend`), developed via small feature branches and Pull Requests. |
| **C-004** | **Version Control Standards** | All Git commit messages must be in **English** following **Conventional Commits** (`feat(...)`, `fix(...)`, `test(...)`, `docs(...)`, `refactor(...)`, `chore(...)`). |
| **C-005** | **Documentation & UML Sync** | Comprehensive English `README.md`, editable **Mermaid (`.mmd`)** UML sources in `docs/uml/` (`backend_clean_capas`, `backend_rest`, `integracion`) with rendered **`.svg`** outputs in `docs/uml/rendered/`, and a root `AI_USAGE.md` transparency log kept in sync with API/contract changes. |
| **C-011** | **Backend Tech Stack (Locked)** | **Node.js 22+**, **TypeScript 6 (ESM)**, **Express 5**, **pnpm 11.9**, **Prisma 7 + PostgreSQL** (`@prisma/adapter-pg`), **Zod 4**, **`@node-rs/argon2`**, **`jsonwebtoken`**, **`helmet`**, **`cors`**, **`swagger-ui-dist`**, **Vitest 4**, and **Supertest 7**. Never add unlisted packages without explicit approval. |
| **C-012** | **No Game Rules on Backend** | Hexagonal board geometry and game mechanics live exclusively in `hexablock-frontend`. The backend stores and validates users, progress, leaderboards, and generic JSON level definitions only. |
| **C-013** | **Mandatory `gameId` Dimension** | All progress records, leaderboard queries/submissions, and level definitions must be strictly scoped by `gameId` (`hexa-lines`, `hexa-fit`, `hexa-sort`, `hexa-merge`, or future variants). |
