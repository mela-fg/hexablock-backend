# UC-B07 — Check Service Health & Serve OpenAPI Documentation

- **ID:** `UC-B07`
- **HTTP Endpoints:** `GET /health`, `GET /openapi.json`, `GET /docs` *(Public)*
- **Linked Requirements:** `FR-052`, `NFR-010`
- **Primary Entities:** `createApp`, `createOpenApiDocsRouter`, `openApiSpec`, `errorMiddleware`
- **Actor:** Load Balancer / CI / Developer / Client

## Preconditions
- Express app instance created via `createApp()`.

## Main Success Flow — Health Probe (`GET /health`)
1. Caller sends `GET /health`.
2. Express responds `200 OK` with `{ success: true, data: { service: "hexablock-api", status: "ok" }, message: "Service healthy" }`.

## Main Success Flow — OpenAPI & Swagger UI (`GET /openapi.json`, `GET /docs`)
1. `GET /openapi.json` returns the OpenAPI `3.1.1` specification (`openApiSpec`) describing all public and JWT-protected operations, schemas, and `{ success, data, message }` envelopes.
2. `GET /docs` serves self-hosted Swagger UI (`swagger-ui-dist`) wired to `/openapi.json` with CSP-compatible headers.

## Alternative Flows
- None.

## Error Handling
- **E1 (Malformed JSON / Oversized Body — `400`):** `errorMiddleware` maps `entity.parse.failed` and `entity.too.large` to `400 Bad Request` (`{ success: false, data: null, message: "Invalid request body" }`).
- **E2 (Unhandled Exception — `500`):** `errorMiddleware` returns `500 Internal Server Error` with sanitized message `"Internal server error"` (never leaking stack traces).

## Postconditions
- Liveness checks and interactive API contracts are available without database dependencies.

## Business Rules
- Every HTTP JSON response across the API uses the uniform `{ success: boolean, data: T | null, message: string }` envelope (`NFR-010`).

## Verification Criteria
- `tests/unit/health.test.ts`, `tests/unit/openapi_spec.test.ts`, `tests/integration/openapi_docs.test.ts`.
