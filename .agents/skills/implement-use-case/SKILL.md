---
name: implement-use-case
description: >-
  Use this skill when implementing or updating a backend use case or HTTP
  endpoint from `docs/specs/usecases/UC-B##.md` in `hexablock-backend`.
---

# Implement Backend Use Case (`UC-B##`)

Follow the Spec-Driven cycle **Specify → Plan → Test → Implement → Verify**:

1. **Read the SSOT First:**
   - Read `docs/specs/usecases/UC-B##.md`, `docs/specs/entity_model.md`, and linked `FR-###` / `NFR-###` / `C-###` items in `docs/specs/requirements_catalog.md`.
2. **Audit Existing Code & Tests:**
   - Inspect `src/domain/`, `src/application/`, `src/adapters/`, `src/infrastructure/`, `tests/api/`, and `tests/mothers/`.
3. **Draft an Implementation Plan:**
   - Map every HTTP route, Zod schema, use-case flow, error code (`400`, `401`, `404`, `409`), and test case; wait for human approval on non-trivial changes.
4. **Write Given-When-Then Tests First:**
   - Extend or create `[SUT]ApiTest` in `tests/api/` and Object Mothers in `tests/mothers/` covering all happy paths, validation errors, and auth guards.
5. **Implement Minimal Compliant Code:**
   - Keep `src/domain/` and `src/application/` free of Express/Prisma imports; wrap new use cases in `LoggingUseCaseDecorator` inside `src/app.ts`; keep `src/infrastructure/openapi/openapi_spec.ts` updated.
6. **Verify & Report:**
   - Run `pnpm typecheck`, `pnpm test`, and `pnpm build` (zero errors, all tests green).
