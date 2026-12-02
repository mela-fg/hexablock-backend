import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('GET /health', () => {
  it('should_return_ok_status_when_health_endpoint_is_called', async () => {
    // Arrange
    const app = createApp();

    // Act
    const response = await request(app).get('/health');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { service: 'hexablock-api', status: 'ok' },
      message: 'Service healthy',
    });
  });
});
