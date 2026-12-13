---
trigger: glob
globs:
  - "prisma/**"
description: PostgreSQL schema and Prisma migration safety rules for hexablock-backend.
---
# Prisma & Migration Rules (`prisma/**`)

1. **Preserve Composite Keys & Indexes:** Never drop or break `@@id([userId, gameId])` on `PlayerProgress`, `@@id([gameId, levelId])` on `GameLevel`, or the deterministic leaderboard indexes on `PlayerScore`.
2. **Additive Migrations Only:** Prefer backward-compatible additive SQL migrations; never edit previously deployed migration files.
3. **No Secrets:** Never hardcode database credentials or commit `.env` files (use `.env.example` for documentation only).
4. **Generic Level Schema (`NFR-008`):** Keep `GameLevel.definition` as generic `Json` so adding a 5th game variant requires zero database schema migrations.
