import request from 'supertest';
import { buildTestApp } from './helpers/testApp';

describe('GET /api/health', () => {
  it('responds with 200 and { status: "ok" }', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});