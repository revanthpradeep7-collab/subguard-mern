import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import {
  advanceRenewalDate,
  escapeCsvCell,
  toMonthlyAmount,
} from '../src/utils/billing.js';

process.env.NODE_ENV = 'test';

let mongoServer;
let app;

function isoDaysFromNow(days) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days))
    .toISOString()
    .slice(0, 10);
}

async function registerUser(overrides = {}) {
  const payload = {
    name: 'Test User',
    email: `user_${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password123!',
    monthlyBudget: 100,
    currency: 'USD',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  assert.equal(res.status, 201, `Expected 201, got ${res.status}: ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user, credentials: payload };
}

describe('Billing utility unit tests', () => {
  it('normalizes weekly, monthly, quarterly, and yearly billing cycles accurately', () => {
    assert.equal(toMonthlyAmount(12, 'monthly'), 12);
    assert.equal(toMonthlyAmount(120, 'yearly'), 10);
    assert.equal(toMonthlyAmount(90, 'quarterly'), 30);
    assert.equal(toMonthlyAmount(12, 'weekly'), 52);
  });

  it('clamps month-end renewal dates safely (Jan 31 -> Feb 28 in non-leap year)', () => {
    const next = advanceRenewalDate('2025-01-31', 'monthly');
    assert.equal(next.toISOString().slice(0, 10), '2025-02-28');

    const leap = advanceRenewalDate('2024-01-31', 'monthly');
    assert.equal(leap.toISOString().slice(0, 10), '2024-02-29');

    const yearly = advanceRenewalDate('2024-02-29', 'yearly');
    assert.equal(yearly.toISOString().slice(0, 10), '2025-02-28');
  });

  it('neutralizes CSV formula injection payloads and escapes quotes', () => {
    assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
    assert.equal(escapeCsvCell('Plan "Pro"'), '"Plan ""Pro"""');
  });
});

describe('SubGuard REST API integration tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { dbName: 'subguard_test' },
    });
    await mongoose.connect(mongoServer.getUri());
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  it('reports healthy API and connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('handles registration, duplicate email rejection, login, and profile updates', async () => {
    const { token, user, credentials } = await registerUser({ email: 'alex@example.com' });
    assert.equal(user.email, 'alex@example.com');
    assert.equal(user.password, undefined);

    const dup = await request(app).post('/api/auth/register').send(credentials);
    assert.equal(dup.status, 409);

    const weak = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: '123',
    });
    assert.equal(weak.status, 400);

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@example.com', password: 'WrongPassword' });
    assert.equal(badLogin.status, 401);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@example.com', password: credentials.password });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const patchRes = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ monthlyBudget: 250, currency: 'EUR' });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.user.monthlyBudget, 250);
    assert.equal(patchRes.body.user.currency, 'EUR');
  });

  it('protects subscription endpoints and isolates data per user', async () => {
    const unauth = await request(app).get('/api/subscriptions');
    assert.equal(unauth.status, 401);

    const userA = await registerUser({ email: 'a@example.com' });
    const userB = await registerUser({ email: 'b@example.com' });

    const created = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        name: 'Private Tool',
        category: 'Productivity',
        amount: 20,
        billingCycle: 'monthly',
        nextRenewalDate: isoDaysFromNow(10),
        status: 'active',
      });
    assert.equal(created.status, 201);

    const subId = created.body.data.id;

    const getAsB = await request(app)
      .get(`/api/subscriptions/${subId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(getAsB.status, 404);

    const delAsB = await request(app)
      .delete(`/api/subscriptions/${subId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(delAsB.status, 404);
  });

  it('validates payloads and returns structured errors', async () => {
    const { token } = await registerUser();

    const invalidAmount = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Bad Amount',
        amount: -5,
        nextRenewalDate: isoDaysFromNow(5),
      });
    assert.equal(invalidAmount.status, 400);
    assert.equal(invalidAmount.body.success, false);

    const unsafeUrl = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Unsafe Link',
        amount: 10,
        nextRenewalDate: isoDaysFromNow(5),
        websiteUrl: 'javascript:alert(1)',
      });
    assert.equal(unsafeUrl.status, 400);

    const badId = await request(app)
      .get('/api/subscriptions/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(badId.status, 400);
  });

  it('supports filtering, sorting, summary aggregation, renewal workflow, and CSV export', async () => {
    const { token } = await registerUser({ monthlyBudget: 50 });

    const createSub = (body) =>
      request(app)
        .post('/api/subscriptions')
        .set('Authorization', `Bearer ${token}`)
        .send(body);

    const annualRes = await createSub({
      name: 'Cloud Hosting',
      provider: 'Acme Cloud',
      category: 'Cloud & Dev',
      amount: 120,
      billingCycle: 'yearly',
      nextRenewalDate: isoDaysFromNow(12),
      status: 'active',
    });
    assert.equal(annualRes.status, 201);

    await createSub({
      name: 'Design Suite',
      provider: 'PixelCo',
      category: 'Productivity',
      amount: 45,
      billingCycle: 'monthly',
      nextRenewalDate: isoDaysFromNow(3),
      status: 'active',
    });

    const trialRes = await createSub({
      name: 'Video Editor',
      provider: 'ClipLab',
      category: 'Entertainment',
      amount: 19,
      billingCycle: 'monthly',
      nextRenewalDate: isoDaysFromNow(5),
      status: 'trial',
    });
    assert.equal(trialRes.status, 201);

    const cancelledRes = await createSub({
      name: '=Old Music',
      category: 'Entertainment',
      amount: 10,
      billingCycle: 'monthly',
      nextRenewalDate: isoDaysFromNow(-4),
      status: 'cancelled',
    });
    assert.equal(cancelledRes.status, 201);

    // Search & filter
    const filtered = await request(app)
      .get('/api/subscriptions?search=pixel&status=active')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.length, 1);
    assert.equal(filtered.body.data[0].name, 'Design Suite');

    // Summary aggregation: active monthly = 120/12 (10) + 45 = 55 > budget 50
    const summaryRes = await request(app)
      .get('/api/subscriptions/summary')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(summaryRes.status, 200);
    const summary = summaryRes.body.data;
    assert.equal(summary.monthlySpend, 55);
    assert.equal(summary.yearlyProjectedSpend, 660);
    assert.equal(summary.isOverBudget, true);
    assert.equal(summary.counts.total, 4);
    assert.equal(summary.counts.active, 2);
    assert.equal(summary.counts.trial, 1);
    assert.equal(summary.counts.cancelled, 1);
    assert.equal(summary.upcomingRenewalsCount, 3);
    assert.equal(summary.trialsEndingSoon.length, 1);

    // Renew trial -> flips to active and logs renewal history
    const renewTrial = await request(app)
      .post(`/api/subscriptions/${trialRes.body.data.id}/renew`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(renewTrial.status, 200);
    assert.equal(renewTrial.body.data.status, 'active');
    assert.equal(renewTrial.body.data.renewalHistory.length, 1);

    // Cannot renew cancelled subscription
    const renewCancelled = await request(app)
      .post(`/api/subscriptions/${cancelledRes.body.data.id}/renew`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(renewCancelled.status, 400);

    // CSV export sanitizes leading '='
    const csvRes = await request(app)
      .get('/api/subscriptions/export')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes(`"'=Old Music"`));
  });
});
