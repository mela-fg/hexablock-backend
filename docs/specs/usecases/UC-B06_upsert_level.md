# UC-B06 — Create & Update Level Definitions (Internal / Version-Guarded)

- **ID:** `UC-B06`
- **HTTP Endpoint:** *Intentionally unexposed to public/player HTTP routes (`POST/PUT /levels` return `404`)*
- **Linked Requirements:** `FR-050`, `NFR-007`, `NFR-008`, `C-012`, `C-013`
- **Primary Entities:** `UpsertLevelUseCase`, `LevelRecord`, `LevelVersionConflictError`, `ILevelRepository`, `PostgresLevelRepository`
- **Actor:** Server-Side Content Management / Admin Tooling

## Preconditions
- `ILevelRepository` (`PostgresLevelRepository`) is connected to PostgreSQL.

## Main Success Flow
1. Server-side content tooling constructs a validated `new LevelRecord({ gameId, levelId, version, definition })`.
   - Constructor verifies valid `GameId`, non-blank `levelId`, positive safe integer `version >= 1`, and deep-freezes plain-JSON `definition` (rejecting cycles, `Symbol` keys, non-finite numbers, NUL bytes, and lone surrogates).
2. `UpsertLevelUseCase.execute(record)` delegates to `ILevelRepository.upsert(record)`.
3. `PostgresLevelRepository.upsert` inserts `(gameId, levelId, version, definition)` if new, or atomically updates it **only when `record.version > stored.version`**.
4. Returns the persisted `LevelRecord`.

## Alternative Flows
- **A1 (Player HTTP Write Attempt):** Any `POST /levels` or `PUT /levels` HTTP request — even with a valid player JWT — receives `404 Not Found` and never invokes `UpsertLevelUseCase`.

## Error Handling
- **E1 (Stale or Duplicate Version):** Attempting to upsert with `record.version <= stored.version` throws `LevelVersionConflictError('Level version must be greater than the stored version')`.
- **E2 (Invalid `LevelRecord` Envelope):** Invalid `gameId`, blank `levelId`, `version <= 0`, or non-JSON `definition` throws `Error` in `LevelRecord` constructor before reaching persistence.

## Postconditions
- New or higher-versioned level JSON definitions become immediately readable via `GET /levels` and `GET /levels/:id` (`UC-B05`) without releasing a new Flutter APK.

## Business Rules
- Until dedicated administrator RBAC is introduced, level write routes are never exposed on the public Express router (`tests/unit/levels_http.test.ts`).
- `version` is strictly monotonically increasing per `(gameId, levelId)`.

## Verification Criteria
- `tests/unit/level_record.test.ts`, `tests/integration/levels_postgres.test.ts`, `tests/unit/levels_http.test.ts`.
