# HexaBlock Backend — Node.js / TypeScript API Agent Guidelines

Stack: **Node.js 22+**, **TypeScript 6 (ESM)**, **Express 5**, **pnpm**, **Prisma 7 + PostgreSQL**, **Zod 4**, **Argon2**, **JWT**, **Swagger/OpenAPI**, **Vitest**, **Supertest**.

## Spec-Driven SSOT (`docs/specs/`)
- **Requirements:** `docs/specs/requirements_catalog.md` (`FR-045`–`FR-050`, `FR-052`, `NFR-002`–`NFR-010`, `C-003`–`C-013`)
- **Domain Glossary:** `docs/specs/entity_model.md` (Prisma ER diagram, domain invariants, cross-repo mapping)
- **Use Cases:** `docs/specs/usecases/UC-B##.md` (read before implementing or modifying behavior; see `.agents/rules/` & `.agents/skills/`)

## Layer Structure (`src/`)
1. `src/domain/`: Entities and domain contracts (`GameId`, `User`, `ProgressRecord`, `LevelRecord`, `ScoreRecord`) with zero Express or Prisma imports.
2. `src/application/`: Use cases implementing `IUseCase<TReq, TRes>` (`RegisterUserUseCase`, `LoginUseCase`, `GetProgressUseCase`, `UpsertProgressUseCase`, `SubmitScoreUseCase`, `GetLeaderboardUseCase`, `ListLevelsUseCase`, `GetLevelUseCase`, `UpsertLevelUseCase`) and ports (`IUserRepository`, `IProgressRepository`, `IScoreRepository`, `ILevelRepository`, `IPasswordHasher`, `ITokenProvider`).
3. `src/adapters/`: Express REST controllers, Zod DTO validators, mappers, auth middleware, and SOLID-based AOP decorators (`LoggingUseCaseDecorator<TReq, TRes>`).
4. `src/infrastructure/`: Express server bootstrap, Prisma/PostgreSQL repositories, JWT/hash providers, OpenAPI/Swagger setup. `src/app.ts` serves as the composition root.

## API & Domain Rules
- **No Game Rules on Backend:** Game mechanics live in the Flutter engine. The backend stores/validates users, progress, leaderboards, and generic JSON level definitions.
- **Mandatory `gameId` Dimension:** Progress, leaderboard queries, and levels are strictly scoped by `gameId` (`hexa-lines`, `hexa-fit`, `hexa-sort`, `hexa-merge`).
- **Generic Level Schema:** One unified `LevelRecord` envelope with variant-specific `definition` JSON payload, supporting `GET /levels?gameId=...`, `GET /levels/:id`, and `POST/PUT /levels`.
- **Progress & Scores:** `ProgressRecord` must track `bestScore`, `completedLevels`, and `starsByLevel`; leaderboard supports both reading (`GET /leaderboard`) and submitting (`POST /leaderboard`).
- **Response Envelope & Security:** Keep consistent JSON responses (`{ success, data, message }`), proper HTTP error codes, `helmet`, `cors`, JWT protection on user routes, and Swagger/OpenAPI docs (`/docs`).

## Git Branch & PR Workflow
- **No Direct Commits to `main`:** Never commit or push directly to `main`/`master`. Always check `git branch --show-current` first and work on a dedicated semantic branch (`feat/<slug>`, `fix/<slug>`, `refactor/<slug>`, `test/<slug>`, `docs/<slug>`, `chore/<slug>`), then open a Pull Request targeting `main` (see `.agents/rules/git-branch-workflow.md`).

## Required Verification Commands
Run before opening or merging any PR:
- `pnpm typecheck`
- `pnpm test` (Vitest + Supertest, naming `should_[expected_result]_when_[condition]`, **Given-When-Then** `// Given` / `// When` / `// Then`, **Test API** `[SUT]ApiTest` with `given_*`/`when_*`/`then_*`, and **Object Mother**; unit tests follow Khorikov's definition: "an automated test that verifies a unit of behavior, runs quickly, and does so in isolation from shared dependencies")
- `pnpm build`
