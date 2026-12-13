import express from 'express';
import request from 'supertest';
import { buildTestApp } from './helpers/testApp';
import { errorHandler } from '../src/middleware/error-handler';

describe('error responses', () => {
  it('returns 400 with a clear message when the request body is not valid JSON', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Request body must be valid JSON' });
  });

  it('returns a JSON 404 for an unknown API route', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Route not found' });
  });

  it('returns a generic 500 for unexpected errors without leaking details', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const app = express();
    app.get('/boom', () => {
      throw new Error('secret internal detail');
    });
    app.use(errorHandler);

    const response = await request(app).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(JSON.stringify(response.body)).not.toContain('secret');
    expect(consoleError).toHaveBeenCalled(); // still logged for developers
    consoleError.mockRestore();
  });
});
