---
trigger: always_on
description: Enforces feature-branch workflow and prohibits direct commits or pushes to main/master in hexablock-backend.
---
# Git Branch & Pull Request Rules (`hexablock-backend`)

1. **No Direct Commits on `main`/`master`:** Never run `git commit` while checked out on `main` or `master`.
2. **Mandatory Branch Check Before Work:** Before starting any new feature, fix, refactor, test, or documentation task, run `git branch --show-current`. If on `main` or `master`, create and switch to a dedicated branch first:
   - `feat/<short-kebab-slug>` — new endpoints, use cases, or capabilities
   - `fix/<short-kebab-slug>` — bug fixes
   - `refactor/<short-kebab-slug>` — internal restructuring without behavior change
   - `test/<short-kebab-slug>` — test suite additions or refactors
   - `docs/<short-kebab-slug>` — specs, README, UML, or documentation updates
   - `chore/<short-kebab-slug>` — tooling, CI, harness, or agent configuration
3. **One Scope per Branch:** Keep each feature branch focused on a single cohesive unit of work so its Pull Request stays reviewable.
4. **PR-Only Integration:** Never push directly to `main`/`master`. Push the feature branch (`git push -u origin <branch>`) and open a Pull Request targeting `main` after required verification commands (`pnpm typecheck`, `pnpm test`, `pnpm build`) pass.
5. **Semantic Commit History:** All commits on the branch must follow Conventional Commits in English (`feat(...)`, `fix(...)`, `refactor(...)`, `test(...)`, `docs(...)`, `chore(...)`).
