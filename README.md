# HexaBlock Suite — REST API

Backend independiente de **HexaBlock Suite**, cuatro juegos hexagonales con un solo motor genérico en el cliente Flutter.

## Estado actual (2026-12-01)
**Starter implementado:** API Express mínima y ruta `GET /health`. **Pendiente:** autenticación JWT, progreso, rankings, niveles dinámicos y PostgreSQL. No se debe afirmar que el backend completo está implementado.

## Tecnologías
Node.js 22+, TypeScript, Express 5, pnpm, Vitest y Supertest. Planeados para fases siguientes: Prisma + PostgreSQL, JWT, Zod, Docker, OpenAPI y despliegue.

## Arquitectura (Clean Architecture)
- **Dominio:** modelos del backend (usuarios, progreso, puntuaciones y niveles).
- **Aplicación:** casos de uso y puertos para repositorios.
- **Adaptadores de interfaz:** controladores HTTP, validación DTO, mapeadores.
- **Infraestructura:** Prisma/PostgreSQL, proveedor JWT, hashing y servidor.
- `src/app.ts` constituye inicialmente la raíz de composición.

La API **no implementa las reglas de los cuatro juegos**; las reglas viven en Flutter. Las definiciones de niveles se transmitirán como JSON.

## Ejecutar
```bash
corepack enable
pnpm install
pnpm typecheck
pnpm test
pnpm dev
```
Abrir http://localhost:3000/health. Para producción: `pnpm build && pnpm start`.

## Endpoints
| Método | Ruta | Estado |
|---|---|---|
| GET | /health | Implementado |
| POST | /auth/register | Pendiente |
| POST | /auth/login | Pendiente |
| GET/PUT | /progress | Pendiente |
| GET | /leaderboard | Pendiente |
| GET | /levels | Pendiente |
| GET | /levels/:id | Pendiente |

## UML
- [UML de backend REST](docs/uml/backend_rest.mmd)
- [UML integrado de cliente y backend](docs/uml/integracion.mmd)

## Calidad y entrega
Los cambios deben incluir pruebas, documentación y revisión humana. No subir archivos `.env`, secretos ni credenciales. Flujo de trabajo recomendado: ramas y Pull Requests, mensajes Conventional Commits. Más detalle en [registro de IA](docs/AI_USAGE.md).

**Pruebas del backend:** aún no reportadas como ejecutadas localmente. El CI intentará ejecutarlas al publicar. 
