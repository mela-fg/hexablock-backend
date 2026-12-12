import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';
import { OpenApiMother } from '../mothers/openapi_mother.js';

export class OpenApiDocsApiTest {
  private readonly app = createApp();
  private operations!: ReturnType<typeof OpenApiMother.operations>;
  private ui!: Response;
  private assets!: Response[];
  private spec!: Response;
  private health!: Response;

  given_public_docs(): void {
    this.operations = OpenApiMother.operations();
  }

  async when_loading_swagger_ui(): Promise<void> {
    this.ui = await request(this.app).get('/docs');
    this.assets = await Promise.all([
      request(this.app).get('/docs/swagger-ui.css'),
      request(this.app).get('/docs/swagger-ui-bundle.js'),
      request(this.app).get('/docs/swagger-initializer.js'),
    ]);
  }

  async when_loading_openapi_and_health(): Promise<void> {
    this.spec = await request(this.app).get('/openapi.json');
    this.health = await request(this.app).get('/health');
  }

  then_should_serve_local_swagger_assets(): void {
    expect(this.ui.status).toBe(200);
    expect(this.ui.type).toBe('text/html');
    expect(this.ui.text).toContain('id="swagger-ui"');
    expect(this.ui.text).not.toMatch(/(?:src|href)="https?:/);
    expect(this.ui.headers['content-security-policy']).toContain("script-src 'self'");
    expect(this.assets.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(this.assets[0].type).toBe('text/css');
    expect(this.assets[1].type).toMatch(/javascript/);
    expect(this.assets[2].text).toContain('url: "/openapi.json"');
    expect(this.assets[2].text).toContain('validatorUrl: null');
  }

  then_should_describe_actual_operations(): void {
    expect(this.spec.status).toBe(200);
    expect(this.spec.type).toBe('application/json');
    const { openapi, paths, components } = this.spec.body;
    expect(openapi).toMatch(/^3\.1\./);
    expect(components.securitySchemes.BearerAuth).toEqual({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' });
    expect(components.schemas.GameId.enum).toEqual(['hexa-lines', 'hexa-fit', 'hexa-sort', 'hexa-merge']);
    expect(components.parameters.GameId).toMatchObject({ name: 'gameId', in: 'query', required: true });
    expect(paths['/levels/{id}'].get.parameters).toContainEqual(
      expect.objectContaining({ name: 'id', in: 'path', required: true }),
    );
    const operations = Object.entries(paths).flatMap(([path, item]) =>
      Object.keys(item as object).map((method) => `${method} ${path}`),
    );
    expect(operations.sort()).toEqual(this.operations.map(({ path, method }) => `${method} ${path}`).sort());

    for (const { path, method, status, errors, requiresJwt } of this.operations) {
      const operation = paths[path][method];
      expect(operation.security).toEqual(requiresJwt ? [{ BearerAuth: [] }] : []);
      const content = operation.responses[status].content['application/json'];
      expect(content.schema.required).toEqual(['success', 'data', 'message']);
      expect(content.example ?? Object.values<{ value: unknown }>(content.examples)[0].value).toMatchObject({
        success: true, message: expect.any(String),
      });
      for (const code of errors) {
        const failure = operation.responses[code].content['application/json'];
        expect(failure.schema.$ref).toBe('#/components/schemas/ErrorEnvelope');
        expect(failure.example).toEqual({ success: false, data: null, message: expect.any(String) });
      }
    }
    expect(paths['/health'].get.responses[200].content['application/json'].example).toEqual(this.health.body);
  }
}
