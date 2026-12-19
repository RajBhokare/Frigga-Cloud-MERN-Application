process.env.JWT_SECRET = 'test-secret';

const request = require('supertest');
const app = require('./app');

describe('PulseWatch API', () => {
  test('GET /api/health returns the service status and timestamp', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      status: 'ok',
      timestamp: expect.any(String)
    });
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });

  test('incident routes require a valid bearer token', async () => {
    const response = await request(app).get('/api/incidents');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Authentication required'
    });
  });

  test('invalid JWTs return the standard unauthorized response', async () => {
    const response = await request(app)
      .get('/api/incidents')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Invalid or expired token');
    expect(response.body.stack).toBeUndefined();
  });
});
