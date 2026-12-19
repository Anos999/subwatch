import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { RenewalLog } from '../src/models/RenewalLog.js';
import { Subscription } from '../src/models/Subscription.js';
import { User } from '../src/models/User.js';

let mongod;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());
  app = createApp();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Subscription.deleteMany({}),
    RenewalLog.deleteMany({}),
  ]);
});

afterAll(async () => {
  await disconnectDB();
  if (mongod) await mongod.stop();
});

describe('SubWatch API integration', () => {
  it('registers, logs in, creates a subscription, renews it, and aggregates dashboard summary', async () => {
    const registerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Riya Sharma',
      email: 'riya@example.com',
      password: 'Password@123',
    });
    expect(registerRes.status).toBe(201);
    const token = registerRes.body.data.accessToken;
    expect(token).toBeTruthy();

    const createRes = await request(app)
      .post('/api/v1/subscriptions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Netflix Standard',
        amount: 499,
        billingCycle: 'monthly',
        category: 'OTT',
        nextRenewalDate: '2025-01-31T00:00:00.000Z',
        status: 'active',
      });
    expect(createRes.status).toBe(201);
    const subId = createRes.body.data.id;

    const renewRes = await request(app)
      .post(`/api/v1/subscriptions/${subId}/renew`)
      .set('Authorization', `Bearer ${token}`);
    expect(renewRes.status).toBe(200);
    expect(renewRes.body.data.subscription.nextRenewalDate.slice(0, 10)).toBe('2025-02-28');

    const summaryRes = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.kpis.monthlyBurn).toBe(499);
    expect(summaryRes.body.data.categoryBreakdown[0].category).toBe('OTT');
    expect(summaryRes.body.data.timeline.length).toBe(1);
  });

  it('rejects invalid payloads with 422 and unauthenticated requests with 401', async () => {
    const unauthRes = await request(app).get('/api/v1/subscriptions');
    expect(unauthRes.status).toBe(401);

    const invalidAuth = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(invalidAuth.status).toBe(422);
    expect(invalidAuth.body.error.code).toBe('VALIDATION_ERROR');
  });
});
