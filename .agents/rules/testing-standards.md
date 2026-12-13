---
trigger: glob
globs:
  - "tests/**"
description: Vitest + Supertest Given-When-Then, Test API, and Object Mother standards for hexablock-backend.
---
# Testing Rules (`tests/**`)

1. **Given-When-Then:** Structure every test with explicit `// Given`, `// When`, and `// Then` sections.
2. **Test API Pattern:** Place all test orchestration and assertions inside `[SUT]ApiTest` classes under `tests/api/` using `given_*`, `when_*`, and `then_*` methods; keep `.test.ts` files strictly declarative.
3. **Object Mother:** Centralize fixture creation in `tests/mothers/` (`AuthMother`, `ProgressMother`, `ScoreMother`, `LevelMother`, `OpenApiMother`).
4. **Naming Convention:** Every test name must match `should_[expected_result]_when_[condition]`.
5. **Opt-In Postgres Isolation:** Keep unit and Supertest HTTP suites runnable without a live database; gate PostgreSQL integration suites cleanly behind test DB env vars.
6. **Unit Test Definition (Khorikov):** Every unit test must be "an automated test that verifies a unit of behavior, runs quickly, and does so in isolation from shared dependencies." Test observable behavior (not individual methods or implementation details), keep suites fast, and replace shared dependencies (PostgreSQL/Prisma, network, filesystem, shared env/global state) with in-memory fakes or test doubles. Tests touching real shared dependencies are integration tests and must be classified and gated as such.
