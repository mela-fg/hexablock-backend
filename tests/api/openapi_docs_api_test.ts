import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';

/**
 * Test API builder for Swagger UI static filesystem asset serving (`/docs`).
 */
export class OpenApiDocsApiTest {
  private readonly app = createApp();
  private ui!: Response;
  private assets!: Response[];

  given_public_docs(): void {
    // App initialized with local swagger-ui-dist asset router.
  }

  async when_loading_swagger_ui(): Promise<void> {
    this.ui = await request(this.app).get('/docs');
    this.assets = await Promise.all([
      request(this.app).get('/docs/swagger-ui.css'),
      request(this.app).get('/docs/swagger-ui-bundle.js'),
      request(this.app).get('/docs/swagger-initializer.js'),
    ]);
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
}
