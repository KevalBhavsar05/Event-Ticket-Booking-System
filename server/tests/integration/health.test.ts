import request from 'supertest';
import { createApp } from '../../src/app';
import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';

describe('Health Check API', () => {
  const app = createApp();

  it('GET /api/health should return 200 and service status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        timestamp: expect.any(String),
      })
    );
  });

  it('GET /api/unknown-route should return 404 with structured error', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });
});
