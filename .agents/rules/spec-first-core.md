---
trigger: always_on
description: Inviolable Spec-First, traceability, security, and architectural rules for hexablock-backend.
---
# Core Spec-First Rules (`hexablock-backend`)

1. **Spec-First:** Before implementing or modifying any endpoint or use case, read `docs/specs/usecases/UC-B##.md`, `docs/specs/entity_model.md`, and `docs/specs/requirements_catalog.md`.
2. **Traceability:** Reference the `UC-B##` / `FR-###` ID in test comments and commit bodies.
3. **Zero Invented Dependencies:** Only import packages declared in `package.json`; never install unlisted packages without explicit approval.
4. **No Game Rules on Backend (`C-012`):** Hex geometry and puzzle mechanics belong exclusively in `hexablock-frontend`. Keep `definition` opaque validated JSON.
5. **Mandatory `gameId` & Security (`C-013`, `UC-B06`):** Scope all progress, rankings, and levels by `GameId`; keep `POST/PUT /levels` unexposed to public player JWTs until dedicated admin RBAC exists.
6. **Ambiguity Gate:** If a spec or OpenAPI contract conflicts with code, pause and propose a spec adjustment before editing code.
