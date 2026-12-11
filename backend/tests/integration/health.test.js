const request = require('supertest');
const app = require('../../src/app');

describe('Health Check API', () => {
  it('GET /api/health returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('service', 'eventora-backend');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('GET /api/unknown-route returns 404 JSON error', async () => {
    const res = await request(app).get('/api/unknown-route');

    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('message');
  });
});
