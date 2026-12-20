require('dotenv').config();
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const Incident = require('../src/models/Incident');
const User = require('../src/models/User');

process.env.JWT_SECRET = 'pulsewatch-integration-test-secret';
const testEmail = `pulsewatch-test-${Date.now()}@example.test`;
const testPassword = 'TestPass123';
const serviceName = `Test Service ${Date.now()}`;
let token;
let userId;
let incidentId;

jest.setTimeout(15000);

beforeAll(async () => {
  const uri = process.env.PULSEWATCH_TEST_MONGO_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);
});

afterAll(async () => {
  if (userId) {
    await Incident.deleteMany({ createdBy: userId });
    await User.deleteOne({ _id: userId });
  }
  await mongoose.disconnect();
});

describe('PulseWatch API integration', () => {
  test('health endpoint returns 200 with a timestamp and no powered-by header', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      status: 'ok',
      timestamp: expect.any(String)
    });
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  test('registers a test user and rejects duplicate registration', async () => {
    const details = { name: 'PulseWatch Test', email: testEmail, password: testPassword };
    const response = await request(app).post('/api/auth/register').send(details);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ name: details.name, email: testEmail });
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
    token = response.body.token;
    userId = response.body.user.id;

    const duplicate = await request(app).post('/api/auth/register').send(details);
    expect(duplicate.status).toBe(409);
  });

  test('rejects incorrect credentials and accepts the correct login', async () => {
    const invalid = await request(app).post('/api/auth/login').send({ email: testEmail, password: 'wrong-password' });
    expect(invalid.status).toBe(401);

    const valid = await request(app).post('/api/auth/login').send({ email: testEmail, password: testPassword });
    expect(valid.status).toBe(200);
    expect(valid.body.user.email).toBe(testEmail);
    token = valid.body.token;
  });

  test('protects incident routes and rejects whitespace and enum validation errors', async () => {
    const unauthorized = await request(app).get('/api/incidents');
    expect(unauthorized.status).toBe(401);

    const whitespace = await request(app).post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '   ', serviceName, description: 'description' });
    expect(whitespace.status).toBe(400);

    const invalidEnum = await request(app).post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Invalid severity test', serviceName, description: 'description', severity: 'Urgent' });
    expect(invalidEnum.status).toBe(400);

    const whitespacePatch = await request(app).patch('/api/incidents/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '   ' });
    expect(whitespacePatch.status).toBe(400);
  });

  test('creates an incident and safely filters searches containing regex syntax', async () => {
    const created = await request(app).post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Cache [edge]+ latency',
        serviceName,
        severity: 'High',
        status: 'Open',
        description: 'A test incident for escaped search matching.'
      });

    expect(created.status).toBe(201);
    expect(created.body.data.title).toBe('Cache [edge]+ latency');
    incidentId = created.body.data._id;

    const search = await request(app).get('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .query({ service: serviceName, search: '[edge]+' });
    expect(search.status).toBe(200);
    expect(search.body.count).toBe(1);
    expect(search.body.data[0]._id).toBe(incidentId);
  });

  test('stamps resolution, reports stats, and clears resolvedAt when reopened', async () => {
    const resolved = await request(app).patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Resolved' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.resolvedAt).toEqual(expect.any(String));

    const stats = await request(app).get('/api/incidents/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(stats.status).toBe(200);
    expect(stats.body.data).toMatchObject({
      total: expect.any(Number),
      open: expect.any(Number),
      investigating: expect.any(Number),
      resolved: expect.any(Number),
      criticalActive: expect.any(Number),
      mttrMinutes: expect.any(Number),
      bySeverity: { Low: expect.any(Number), Medium: expect.any(Number), High: expect.any(Number), Critical: expect.any(Number) }
    });
    expect(stats.body.data.resolved).toBeGreaterThan(0);

    const reopened = await request(app).patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Open' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.resolvedAt).toBeNull();
  });

  test('returns 400 for malformed object IDs and 404 for a missing valid ID', async () => {
    const malformed = await request(app).patch('/api/incidents/not-an-object-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Open' });
    expect(malformed.status).toBe(400);

    const malformedDelete = await request(app).delete('/api/incidents/not-an-object-id')
      .set('Authorization', `Bearer ${token}`);
    expect(malformedDelete.status).toBe(400);

    const missing = await request(app).delete('/api/incidents/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });

  test('deletes the created incident and returns 404 for a repeated delete', async () => {
    const deleted = await request(app).delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.message).toBe('Incident deleted');

    const repeated = await request(app).delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(repeated.status).toBe(404);
  });
});
