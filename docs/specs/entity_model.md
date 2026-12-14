# Entity Model & Domain Glossary — HexaBlock Suite (Backend REST API)

> **Scope:** Conceptual domain model, persistence mapping, and ubiquitous vocabulary for `hexablock-backend` (`src/domain/`, `prisma/schema.prisma`).
> **Companion Specs:** [requirements_catalog.md](requirements_catalog.md) · Detailed UML in [../uml/backend_rest.mmd](../uml/backend_rest.mmd) and [../uml/backend_clean_capas.mmd](../uml/backend_clean_capas.mmd).
> **Rule:** Every entity name, invariant, and `gameId` slug below is canonical. The backend holds **zero game rules** (`C-012`); it stores and validates users, progress, leaderboards, and generic level definitions only.

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    User {
        uuid id PK
        string email UK
        string username UK
        string passwordHash
        timestamptz createdAt
    }

    PlayerProgress {
        uuid userId PK, FK
        string gameId PK
        bigint bestScore
        string[] completedLevels
        json starsByLevel
        timestamptz updatedAt
    }

    PlayerScore {
        uuid id PK
        uuid userId FK
        string gameId
        string levelId "nullable"
        bigint score
        timestamptz achievedAt
    }

    GameLevel {
        string gameId PK
        string levelId PK
        bigint version
        json definition
    }

    User ||--o{ PlayerProgress : "tracks per gameId"
    User ||--o{ PlayerScore : "submits rankings"
```

---

## 2. Shared Domain Glossary (`src/domain/` & `prisma/schema.prisma`)

| Domain Entity (`src/domain/`) | Prisma Model (`prisma/schema.prisma`) | Linked FR / C | Definition, Fields & Invariants |
| :--- | :--- | :--- | :--- |
| **`GameId`** (`game_id.ts`) | `gameId: String` | `FR-047`–`FR-050`, `C-013` | Closed union of canonical variant slugs: `'hexa-lines' \| 'hexa-fit' \| 'hexa-sort' \| 'hexa-merge'`. Validated via `isGameId(value)`. Mandatory dimension across progress, scores, and levels. |
| **`User`** (`user.ts`) | `User` | `FR-045`, `FR-046`, `FR-054`, `NFR-007` | Registered account (`id: UUID`, unique `email`, unique lowercase ASCII `username`, Argon2 `passwordHash`, `createdAt`). All fields must be non-blank and `createdAt` must be a valid `Date`. Zero Express/Prisma/JWT imports. |
| **`ProgressRecord`** (`progress_record.ts`) | `PlayerProgress` (`@@id([userId, gameId])`) | `FR-047`, `C-013` | Per-user, per-variant progress (`userId`, `gameId`, non-negative integer `bestScore`, deduplicated frozen `completedLevels: readonly string[]`, frozen `starsByLevel: Readonly<Record<string, number>>`, `updatedAt`). Provides **`merge(incoming)`**: keeps `max(bestScore)`, unions `completedLevels`, keeps per-level `max(stars)`, and keeps `max(updatedAt)`. |
| **`ScoreRecord`** (`score_record.ts`) | `PlayerScore` | `FR-048`, `C-013` | Immutable leaderboard submission (`id: UUID`, `userId`, `gameId`, optional non-blank `levelId` without NUL bytes, non-negative integer `score`, `achievedAt`). Indexed by `(gameId, score DESC, achievedAt, id)` and `(gameId, levelId, score DESC, achievedAt, id)` for deterministic tie-breaking. |
| **`LevelRecord`** (`level_record.ts`) | `GameLevel` (`@@id([gameId, levelId])`) | `FR-049`, `FR-050`, `NFR-008`, `C-012` | Variant-agnostic level envelope (`gameId`, non-blank `levelId`, positive integer `version`, deep-frozen JSON object `definition: LevelDefinition`). Rejects cyclic objects, `Symbol` keys, non-finite numbers, and invalid UTF-16 surrogates / NUL bytes. |

---

## 3. Application Layer Ports & Use Cases (`src/application/`)

| Type | Names | Responsibility |
| :--- | :--- | :--- |
| **Core Contract** | `IUseCase<TReq, TRes>` | Generic use-case boundary wrapped by `LoggingUseCaseDecorator<TReq, TRes>` (`NFR-004`). |
| **Output Ports** | `IUserRepository`, `IProgressRepository`, `IScoreRepository`, `ILevelRepository`, `IPasswordHasher`, `ITokenProvider` | Pure TypeScript interfaces implemented by Prisma/PostgreSQL, Argon2, and JWT adapters in `src/infrastructure/`. |
| **Use Cases** | `RegisterUserUseCase`, `LoginUseCase`, `GetProgressUseCase`, `UpsertProgressUseCase`, `SubmitScoreUseCase`, `GetLeaderboardUseCase`, `ListLevelsUseCase`, `GetLevelUseCase`, `UpsertLevelUseCase` | Orchestrate domain invariants and output ports with zero HTTP/Express coupling (`NFR-003`). |
| **Domain/App Errors** | `auth_errors.ts` + Zod validation | Mapped uniformly to `{ success, data, message }` envelopes and HTTP status codes (`400`, `401`, `404`, `409`, `500`) by `errorMiddleware` (`NFR-010`). |

---

## 4. Cross-Repository Contract Alignment

| Concept | `hexablock-frontend` (Dart) | `hexablock-backend` (TypeScript) | Wire Format / Notes |
| :--- | :--- | :--- | :--- |
| **Variant Slug** | `String gameId` | `GameId` union | Exact strings: `hexa-lines`, `hexa-fit`, `hexa-sort`, `hexa-merge`. |
| **Player Progress** | `PlayerProgress` | `ProgressRecord` (`PlayerProgress` table) | `gameId`, `bestScore`, `completedLevels`, `starsByLevel` (backend adds `userId`, `updatedAt` and merges monotonically). |
| **Leaderboard Entry / Score** | `ScoreSubmission`, `LeaderboardEntry` | `ScoreRecord` (`PlayerScore` table) | Scoped by `gameId` + optional `levelId`; ranked descending by `score`. The application `LeaderboardEntry` projects the current username from `User` without storing it in `PlayerScore`. |
| **Level Blueprint** | `LevelDefinition<TPiece>` | `LevelRecord` (`GameLevel` table) | Backend stores opaque validated JSON `definition` + `version`; frontend parses into typed `BoardShape` + `List<TPiece>`. |
| **Auth Session** | `AuthCredentials`, `AuthSession` | `RegisterUserRequest`, `AuthRequest`, `AuthResponse`, `User` | Username and JWT Bearer token returned on `POST /auth/register` and `POST /auth/login`. |
