# UC-B04 — Submit Score & Query Global Leaderboard

- **ID:** `UC-B04`
- **HTTP Endpoints:** `POST /leaderboard` *(JWT Bearer Required)* & `GET /leaderboard?gameId=<GameId>[&levelId=...]` *(Public)*
- **Linked Requirements:** `FR-048`, `FR-054`, `NFR-004`, `NFR-007`, `NFR-010`, `C-013`
- **Primary Entities:** `SubmitScoreUseCase`, `GetLeaderboardUseCase`, `RankingController`, `ScoreRecord`, `LeaderboardEntry`, `LeaderboardQuery`, `IScoreRepository`, `PostgresScoreRepository`
- **Actor:** Player Client (Authenticated for `POST`, Public for `GET`)

## Preconditions
- `IScoreRepository` is configured in `createApp()`.
- For `POST /leaderboard`, a valid JWT Bearer token is required.

## Main Success Flow — Submit Score (`POST /leaderboard`)
1. `RankingController.submitScore` validates `{ gameId, score, levelId? }` (`score` non-negative integer; optional `levelId` non-blank without NUL bytes).
2. The controller constructs `new ScoreRecord({ id: randomUUID(), userId: response.locals.userId, gameId, levelId, score, achievedAt: new Date() })`.
3. `SubmitScoreUseCase.execute(record)` persists the submission via `IScoreRepository.save(record)`.
4. `RankingController` responds `201 Created` with `{ success: true, data: savedScore, message: "Score submitted" }`.

## Main Success Flow — Query Leaderboard (`GET /leaderboard`)
1. `RankingController.getLeaderboard` validates query `{ gameId, levelId? }`.
2. `GetLeaderboardUseCase.execute({ gameId, levelId })` validates `isGameId(gameId)` and optional `isScoreLevelId(levelId)`, then queries `IScoreRepository.query(gameId, levelId)`.
3. The repository returns up to `leaderboardLimit` (`100`) entries ordered deterministically by `score DESC, achievedAt ASC, id ASC`.
4. The repository projects the current `User.username` through the score relation in a batched read. It does not return email or password hash.
5. `RankingController` responds `200 OK` with `{ success: true, data: leaderboardEntries, message: "Leaderboard retrieved" }`.

## Alternative Flows
- **A1 (Game-Wide vs. Level-Scoped Ranking):** Omitting `levelId` returns top submissions across the entire `gameId`; providing `levelId` filters to exact `levelId` matches.
- **A2 (Empty Leaderboard):** Returns `200 OK` with `data: []`.

## Error Handling
- **E1 (Unauthenticated `POST` — `401`):** Missing/invalid JWT throws `AuthenticationError` → `401 Unauthorized`.
- **E2 (Invalid `gameId`, Blank `levelId`, or Negative `score` — `400`):** Throws `ValidationError` → `400 Bad Request`.

## Postconditions
- New `ScoreRecord` is persisted with server-assigned UUID, JWT `userId`, and server UTC `achievedAt`.

## Business Rules
- Tie-breaking is strictly deterministic: earlier `achievedAt` wins ties on `score`, followed by ascending UUID `id`.

## Verification Criteria
- `tests/unit/submit_score_use_case.test.ts`, `tests/unit/get_leaderboard_use_case.test.ts`, `tests/unit/ranking_http.test.ts`, `tests/integration/leaderboard_postgres.test.ts`.
