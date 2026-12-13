# UC-B05 — List & Read Generic Level Definitions

- **ID:** `UC-B05`
- **HTTP Endpoints:** `GET /levels?gameId=<GameId>` & `GET /levels/:id?gameId=<GameId>` *(Public)*
- **Linked Requirements:** `FR-049`, `NFR-004`, `NFR-008`, `NFR-010`, `C-012`, `C-013`
- **Primary Entities:** `ListLevelsUseCase`, `GetLevelUseCase`, `LevelController`, `LevelRecord`, `LevelQuery`, `GameId`, `ILevelRepository`, `PostgresLevelRepository`
- **Actor:** Player Client (Guest or Authenticated)

## Preconditions
- `ILevelRepository` is wired in `createApp()`.

## Main Success Flow — List Levels (`GET /levels`)
1. `LevelController.listLevels` validates query `{ gameId }` against `GameId`.
2. `ListLevelsUseCase.execute(gameId)` validates `isGameId(gameId)` and calls `ILevelRepository.listByGame(gameId)`.
3. `LevelController` responds `200 OK` with `{ success: true, data: levels, message: "Levels retrieved" }` ordered by `levelId`.

## Main Success Flow — Read Single Level (`GET /levels/:id`)
1. `LevelController.getLevel` validates query `{ gameId }` and path parameter `:id` (`isLevelId`).
2. `GetLevelUseCase.execute({ gameId, levelId })` validates `isGameId(gameId)` and `isLevelId(levelId)`, then calls `ILevelRepository.get(gameId, levelId)`.
3. When found, `LevelController` responds `200 OK` with `{ success: true, data: level, message: "Level retrieved" }`.

## Alternative Flows
- **A1 (Empty Level Catalog):** `GET /levels?gameId=...` returns `200 OK` with `data: []`.
- **A2 (Same `levelId` Across Multiple Variants):** Composite primary key `(gameId, levelId)` isolates each variant's level catalog cleanly.

## Error Handling
- **E1 (Invalid `gameId` or Blank `levelId` — `400`):** Throws `ValidationError('Invalid level query')` → `400 Bad Request`.
- **E2 (Level Not Found — `404`):** When `ILevelRepository.get` returns `null`, `LevelController` responds `404 Not Found` (`{ success: false, data: null, message: "Level not found" }`).

## Postconditions
- No database state is modified; deep-frozen `LevelRecord` envelopes are serialized without backend interpretation of variant-specific `definition` rules (`C-012`).

## Business Rules
- Both endpoints are public so guest players can download level definitions offline/unauthenticated.

## Verification Criteria
- `tests/unit/levels_http.test.ts`, `tests/integration/levels_postgres.test.ts`, `tests/unit/level_record.test.ts`.
