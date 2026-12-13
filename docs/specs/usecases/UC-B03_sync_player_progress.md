# UC-B03 — Read & Monotonically Sync Player Progress

- **ID:** `UC-B03`
- **HTTP Endpoints:** `GET /progress?gameId=<GameId>` & `PUT /progress` *(JWT Bearer Required)*
- **Linked Requirements:** `FR-047`, `NFR-004`, `NFR-007`, `NFR-010`, `C-013`
- **Primary Entities:** `GetProgressUseCase`, `UpsertProgressUseCase`, `ProgressController`, `ProgressRecord`, `GameId`, `IProgressRepository`, `PostgresProgressRepository`
- **Actor:** Authenticated Player Client

## Preconditions
- Request carries a valid JWT Bearer token (`response.locals.userId` populated by `AuthMiddleware`).

## Main Success Flow — Read Progress (`GET /progress`)
1. `ProgressController.getProgress` validates `request.query.gameId` against `GameId`.
2. `GetProgressUseCase.execute({ userId, gameId })` validates non-blank `userId` and valid `GameId`, then calls `IProgressRepository.findByUser(userId, gameId)`.
3. `ProgressController` responds `200 OK` with `{ success: true, data: record, message: "Progress found" }` (or `data: null, message: "No progress found"`).

## Main Success Flow — Upsert / Merge Progress (`PUT /progress`)
1. `ProgressController.upsertProgress` validates `{ gameId, bestScore, completedLevels, starsByLevel }` via Zod, constructs `new ProgressRecord({ ...body, userId, updatedAt: new Date() })`, and calls `UpsertProgressUseCase.execute(record)`.
2. `IProgressRepository.upsert(record)` executes an atomic upsert (`Serializable` transaction with exponential-backoff retry on `P2034`/`P2002` in `PostgresProgressRepository`):
   - If a record already exists for `(userId, gameId)`, applies **`current.merge(record)`**: `max(bestScore)`, deduplicated union of `completedLevels`, per-level `max(starsByLevel)`, and `max(updatedAt)`.
   - Otherwise inserts `record`.
3. `ProgressController` responds `200 OK` with `{ success: true, data: savedProgress, message: "Progress saved" }`.

## Alternative Flows
- **A1 (First Progress Read):** Returns `200 OK` with `data: null` (never `404`) when the player has not yet synced progress for that `gameId`.

## Error Handling
- **E1 (Missing/Invalid JWT — `401`):** `AuthMiddleware` rejects with `401 Unauthorized`.
- **E2 (Invalid `gameId` or Negative Scores/Stars — `400`):** Throws `ValidationError` → `400 Bad Request`.

## Postconditions
- Stored `(userId, gameId)` progress never loses achievements under out-of-order or concurrent client syncs.

## Business Rules
- `userId` is always taken from the verified JWT (`response.locals.userId`), never trusted from request body/query.
- Every `IProgressRepository.upsert` implementation (`PostgresProgressRepository`, `InMemoryProgressRepository`) must enforce `ProgressRecord.merge` semantics.

## Verification Criteria
- `tests/unit/progress_record.test.ts`, `tests/unit/get_progress_use_case.test.ts`, `tests/unit/upsert_progress_use_case.test.ts`, `tests/unit/progress_http.test.ts`, `tests/integration/progress_postgres.test.ts`.
