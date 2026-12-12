import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { Router } from 'express';
import helmet from 'helmet';

import { openApiSpec } from './openapi_spec.js';

const require = createRequire(import.meta.url);
const swaggerDirectory = dirname(require.resolve('swagger-ui-dist'));

export function createOpenApiDocsRouter() {
  const router = Router();

  router.get('/openapi.json', (_request, response) => response.json(openApiSpec));
  router.get('/docs',
    helmet.contentSecurityPolicy({ directives: { upgradeInsecureRequests: null } }),
    (_request, response) => response.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>HexaBlock Suite API</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css">
    <script defer src="/docs/swagger-ui-bundle.js"></script>
    <script defer src="/docs/swagger-initializer.js"></script>
  </head>
  <body><div id="swagger-ui"></div></body>
</html>`),
  );
  router.get('/docs/swagger-initializer.js', (_request, response) => response.type('js').send(
    'SwaggerUIBundle({ url: "/openapi.json", dom_id: "#swagger-ui", validatorUrl: null, persistAuthorization: false });',
  ));
  for (const asset of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
    router.get(`/docs/${asset}`, (_request, response, next) => {
      response.sendFile(asset, { root: swaggerDirectory }, (error) => {
        if (error) next(error);
      });
    });
  }

  return router;
}
