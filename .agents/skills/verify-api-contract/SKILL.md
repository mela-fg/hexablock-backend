---
name: verify-api-contract
description: >-
  Use this skill when auditing or verifying REST API envelopes, Zod validation,
  JWT protection, OpenAPI parity, and security boundaries in `hexablock-backend`.
---

# Verify Backend API Contract & Security Boundaries

Run through this deterministic checklist whenever controllers, middleware, or OpenAPI change:

1. **Uniform Response Envelope (`NFR-010`):**
   - Confirm every route returns `{ success: true, data, message }` on success and `errorMiddleware` returns `{ success: false, data: null, message }` on `400`, `401`, `404`, `409`, and `500` (never leaking stack traces).
2. **JWT & Ownership Enforcement (`NFR-007`, `UC-B02`, `UC-B03`, `UC-B04`):**
   - Verify `AuthMiddleware.authenticate` protects `GET /progress`, `PUT /progress`, and `POST /leaderboard`.
   - Verify `userId` is always sourced from `response.locals.userId` (never from request body/query).
   - Verify `POST /levels` and `PUT /levels` remain unexposed (`404`) to player JWTs (`UC-B06`).
3. **Domain & Port Guarantees:**
   - Verify `gameId` is validated against `GameId` (`hexa-lines`, `hexa-fit`, `hexa-sort`, `hexa-merge`).
   - Verify `ProgressRecord.merge()` monotonic rules and `LevelVersionConflictError` higher-version guard remain intact.
4. **OpenAPI & Automated Verification:**
   - Verify `src/infrastructure/openapi/openapi_spec.ts` matches `src/app.ts` routes 1:1.
   - Run `pnpm typecheck`, `pnpm test`, and `pnpm build`.
