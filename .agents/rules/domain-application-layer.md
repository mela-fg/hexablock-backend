---
trigger: glob
globs:
  - "src/domain/**"
  - "src/application/**"
description: Pure TypeScript Clean Architecture invariants for backend domain and application layers.
---
# Domain & Application Layer Rules (`src/domain/**`, `src/application/**`)

1. **Zero Framework Imports:** Never import `express`, `prisma`, `zod`, `jsonwebtoken`, or `@node-rs/argon2` inside `src/domain/` or `src/application/`.
2. **Typed Application Errors:** Throw `ValidationError`, `AuthenticationError`, or `ConflictError` (`src/application/auth_errors.ts`) rather than untyped `Error` so `errorMiddleware` maps status codes deterministically (`400`, `401`, `409`).
3. **Domain Invariants:** Preserve monotonic `ProgressRecord.merge()`, deep-frozen JSON validation in `LevelRecord`, non-negative integer scores in `ScoreRecord`, and non-blank `User` invariants.
4. **AOP Compatibility:** Every application use case must implement `IUseCase<TReq, TRes>` so `LoggingUseCaseDecorator` wraps it uniformly in `src/app.ts`.
