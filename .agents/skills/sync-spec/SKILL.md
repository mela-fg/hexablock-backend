---
name: sync-spec
description: >-
  Use this skill when modifying backend requirements, API contracts, OpenAPI
  schemas, or UML diagrams in `hexablock-backend` to enforce spec-first
  synchronization.
---

# Sync Specification, OpenAPI, UML, Code & Tests (`hexablock-backend`)

Apply the **Golden Rule of Spec-Driven Maintenance**: change the spec first, then synchronize OpenAPI, UML, code, and tests.

1. **Update SSOT Specs First (`docs/specs/`):**
   - Update `docs/specs/requirements_catalog.md`, `docs/specs/entity_model.md`, and affected `docs/specs/usecases/UC-B##.md`.
2. **Sync OpenAPI & UML Diagrams:**
   - Update `src/infrastructure/openapi/openapi_spec.ts` to match every public/protected route, schema, and status code.
   - Update affected `.mmd` files in `docs/uml/` (`backend_clean_capas`, `backend_rest`, `integracion`) and re-render `docs/uml/rendered/*.svg`.
3. **Synchronize Code & Tests Incrementally:**
   - Apply targeted updates to `src/` and `tests/` (`tests/api/`, `tests/mothers/`, `tests/*.test.ts`).
4. **Log Significant Changes & Verify:**
   - Append a concise entry to root `AI_USAGE.md` for significant changes.
   - Run `pnpm typecheck`, `pnpm test`, and `pnpm build`.
