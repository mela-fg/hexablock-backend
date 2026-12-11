import type { Express } from 'express';
import request, { type Response } from 'supertest';
import { expect } from 'vitest';

import { createApp } from '../../src/app.js';

/**
 * Test API builder for the `/health` endpoint.
 */
export class HealthApiTest {
  private app!: Express;
  private response!: Response;

  given_health_app(): void {
    this.app = createApp();
  }

  async when_calling_health(): Promise<void> {
    this.response = await request(this.app).get('/health');
  }

  then_should_return_ok_status(): void {
    expect(this.response.status).toBe(200);
    expect(this.response.body).toEqual({
      success: true,
      data: { service: 'hexablock-api', status: 'ok' },
      message: 'Service healthy',
    });
  }
}
