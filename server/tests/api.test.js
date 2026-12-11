import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';

// These tests use a SEPARATE database (resolveit_test) on the same cluster, so real data is never touched.
const api = request(app);
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const goodIssue = {
  title: 'Printer not working',
  description: 'The office printer shows offline for everyone',
  category: 'Hardware',
  priority: 'High',
};

let user, user2, admin; // { token, id }
let issueId;

async function signup(name, email) {
  const res = await api.post('/api/auth/register').send({ name, email, password: 'password123' });
  return { token: res.body.data.token, id: res.body.data.user._id };
}

beforeAll(async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in server/.env');
  await connectDB({ dbName: 'resolveit_test' });
  expect(mongoose.connection.name).toBe('resolveit_test'); // safety: never wipe the real database
  await mongoose.connection.dropDatabase();
  await Promise.all([User.createIndexes(), Issue.createIndexes()]);

  user = await signup('Asha Verma', 'asha@test.com');
  user2 = await signup('Ravi Kumar', 'ravi@test.com');

  // Admins can only be created outside the public API (seed script / direct DB)
  await User.create({ name: 'Priya Admin', email: 'admin@test.com', password: 'password123', role: 'admin' });
  const login = await api.post('/api/auth/login').send({ email: 'admin@test.com', password: 'password123' });
  admin = { token: login.body.data.token, id: login.body.data.user._id };
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Authentication', () => {
  it('registers a user: 201, token, no password in response', async () => {
    const res = await api.post('/api/auth/register').send({ name: 'New Person', email: 'new@test.com', password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('ignores a role sent at registration (cannot self-promote to admin)', async () => {
    const res = await api.post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'password123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
  });

  it('stores only a bcrypt hash of the password', async () => {
    const stored = await User.findOne({ email: 'asha@test.com' }).select('+password');
    expect(stored.password).not.toBe('password123');
    expect(stored.password.startsWith('$2')).toBe(true);
  });

  it('rejects a duplicate email with 409', async () => {
    const res = await api.post('/api/auth/register').send({ name: 'Copy', email: 'ASHA@test.com', password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('rejects a short password and an invalid email with 400', async () => {
    const short = await api.post('/api/auth/register').send({ name: 'Short', email: 'short@test.com', password: '123' });
    const bad = await api.post('/api/auth/register').send({ name: 'Bad', email: 'not-an-email', password: 'password123' });
    expect(short.status).toBe(400);
    expect(bad.status).toBe(400);
  });

  it('logs in with correct credentials', async () => {
    const res = await api.post('/api/auth/login').send({ email: 'asha@test.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('gives the same 401 for wrong password and unknown email', async () => {
    const wrongPw = await api.post('/api/auth/login').send({ email: 'asha@test.com', password: 'wrongpassword' });
    const unknown = await api.post('/api/auth/login').send({ email: 'nobody@test.com', password: 'password123' });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe(unknown.body.message);
  });

  it('blocks NoSQL injection and empty bodies on login with 400', async () => {
    const inject = await api.post('/api/auth/login').send({ email: { $ne: null }, password: 'x' });
    const empty = await api.post('/api/auth/login').send({});
    expect(inject.status).toBe(400);
    expect(empty.status).toBe(400);
  });

  it('protects /auth/me: 401 without a token or with a fake one, 200 with a real one', async () => {
    expect((await api.get('/api/auth/me')).status).toBe(401);
    expect((await api.get('/api/auth/me').set(bearer('abc.def.ghi'))).status).toBe(401);
    const ok = await api.get('/api/auth/me').set(bearer(user.token));
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.email).toBe('asha@test.com');
  });
});

describe('Issues: create and validation', () => {
  it('creates an issue (201) owned by the logged-in user', async () => {
    const res = await api.post('/api/issues').set(bearer(user.token)).send(goodIssue);
    expect(res.status).toBe(201);
    expect(res.body.data.issue.status).toBe('Open');
    expect(res.body.data.issue.createdBy).toBe(user.id);
    issueId = res.body.data.issue._id;
  });

  it('ignores protected fields sent by a regular user (mass assignment)', async () => {
    const res = await api
      .post('/api/issues')
      .set(bearer(user.token))
      .send({ ...goodIssue, title: 'Mass assignment test', status: 'Resolved', assignedTo: user2.id, resolutionTime: 5, createdBy: user2.id });
    expect(res.status).toBe(201);
    const issue = res.body.data.issue;
    expect(issue.status).toBe('Open');
    expect(issue.assignedTo).toBeNull();
    expect(issue.resolutionTime).toBeNull();
    expect(issue.createdBy).toBe(user.id);
    await api.delete(`/api/issues/${issue._id}`).set(bearer(user.token));
  });

  it('requires login to create an issue', async () => {
    expect((await api.post('/api/issues').send(goodIssue)).status).toBe(401);
  });

  it('rejects missing title, short description and invalid priority with 400', async () => {
    const noTitle = await api.post('/api/issues').set(bearer(user.token)).send({ ...goodIssue, title: '' });
    const shortDesc = await api.post('/api/issues').set(bearer(user.token)).send({ ...goodIssue, description: 'short' });
    const badPriority = await api.post('/api/issues').set(bearer(user.token)).send({ ...goodIssue, priority: 'Urgent' });
    expect(noTitle.status).toBe(400);
    expect(shortDesc.status).toBe(400);
    expect(badPriority.status).toBe(400);
  });
});

describe('Issues: reading, searching and access control', () => {
  it('gets one issue with the reporter populated', async () => {
    const res = await api.get(`/api/issues/${issueId}`).set(bearer(user.token));
    expect(res.status).toBe(200);
    expect(res.body.data.issue.createdBy.name).toBe('Asha Verma');
    expect(res.body.data.issue.createdBy.password).toBeUndefined();
  });

  it('returns 400 for an invalid id and 404 for an unknown id', async () => {
    expect((await api.get('/api/issues/abc').set(bearer(user.token))).status).toBe(400);
    expect((await api.get(`/api/issues/${new mongoose.Types.ObjectId()}`).set(bearer(user.token))).status).toBe(404);
  });

  it("forbids reading, editing, deleting or commenting on someone else's issue (403)", async () => {
    const read = await api.get(`/api/issues/${issueId}`).set(bearer(user2.token));
    const edit = await api.put(`/api/issues/${issueId}`).set(bearer(user2.token)).send({ title: 'Hacked title' });
    const del = await api.delete(`/api/issues/${issueId}`).set(bearer(user2.token));
    const comment = await api.post(`/api/issues/${issueId}/comments`).set(bearer(user2.token)).send({ message: 'hi' });
    expect([read.status, edit.status, del.status, comment.status]).toEqual([403, 403, 403, 403]);
  });

  it('lists only the current user\'s issues', async () => {
    const mine = await api.get('/api/issues').set(bearer(user.token));
    const theirs = await api.get('/api/issues').set(bearer(user2.token));
    expect(mine.body.data.issues).toHaveLength(1);
    expect(theirs.body.data.issues).toHaveLength(0);
  });

  it('supports partial case-insensitive title search, filters and pagination', async () => {
    const other = await signup('Pager', 'pager@test.com');
    await Issue.insertMany(
      Array.from({ length: 12 }, (_, i) => ({
        title: `Pager issue ${i}`,
        description: 'Generated for the pagination test',
        priority: i % 2 ? 'Low' : 'Critical',
        category: 'Software',
        createdBy: other.id,
      }))
    );
    const page = await api.get('/api/issues?limit=5&page=3').set(bearer(other.token));
    expect(page.body.data.pagination).toMatchObject({ page: 3, limit: 5, total: 12, pages: 3 });
    expect(page.body.data.issues).toHaveLength(2);

    const search = await api.get('/api/issues?search=PRINT').set(bearer(user.token));
    expect(search.body.data.issues.map((i) => i.title)).toContain('Printer not working');

    const critical = await api.get('/api/issues?priority=Critical').set(bearer(other.token));
    expect(critical.body.data.pagination.total).toBe(6);

    const none = await api.get('/api/issues?status=Resolved').set(bearer(other.token));
    expect(none.body.data.issues).toHaveLength(0);
  });

  it('does not let a search string act as a regex', async () => {
    const res = await api.get('/api/issues?search=.*').set(bearer(user.token));
    expect(res.status).toBe(200);
    expect(res.body.data.issues).toHaveLength(0);
  });
});

describe('Comments', () => {
  it('adds a comment with the author name', async () => {
    const res = await api.post(`/api/issues/${issueId}/comments`).set(bearer(user.token)).send({ message: 'Any update?' });
    expect(res.status).toBe(201);
    expect(res.body.data.comment.author.name).toBe('Asha Verma');
    expect(res.body.data.comment.createdAt).toBeTruthy();
  });

  it('rejects an empty comment with 400 and requires login', async () => {
    expect((await api.post(`/api/issues/${issueId}/comments`).set(bearer(user.token)).send({ message: '   ' })).status).toBe(400);
    expect((await api.post(`/api/issues/${issueId}/comments`).send({ message: 'hi' })).status).toBe(401);
  });

  it('lets an admin comment and returns all comments in order', async () => {
    await api.post(`/api/issues/${issueId}/comments`).set(bearer(admin.token)).send({ message: 'We are looking into it.' });
    const res = await api.get(`/api/issues/${issueId}`).set(bearer(user.token));
    const comments = res.body.data.issue.comments;
    expect(comments.map((c) => c.author.name)).toEqual(['Asha Verma', 'Priya Admin']);
  });
});

describe('Admin access', () => {
  it('blocks regular users from every admin endpoint (403)', async () => {
    const calls = [
      api.get('/api/admin/users'),
      api.get('/api/admin/analytics'),
      api.patch(`/api/admin/issues/${issueId}/status`).send({ status: 'Resolved' }),
      api.patch(`/api/admin/issues/${issueId}/priority`).send({ priority: 'Low' }),
      api.patch(`/api/admin/issues/${issueId}/assign`).send({ assignedTo: user.id }),
    ];
    const results = await Promise.all(calls.map((c) => c.set(bearer(user.token))));
    expect(results.map((r) => r.status)).toEqual([403, 403, 403, 403, 403]);
  });

  it('rejects admin routes without a token (401)', async () => {
    expect((await api.get('/api/admin/users')).status).toBe(401);
  });

  it('lets an admin list users without exposing passwords', async () => {
    const res = await api.get('/api/admin/users').set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.data.users.length).toBeGreaterThanOrEqual(3);
    expect(res.body.data.users.every((u) => u.password === undefined)).toBe(true);
    expect(res.body.data.pagination.total).toBe(res.body.data.users.length);
  });

  it('lets an admin see every issue', async () => {
    const res = await api.get('/api/issues?limit=100').set(bearer(admin.token));
    expect(res.body.data.pagination.total).toBe(await Issue.countDocuments());
  });

  it('assigns an issue; the assignee can then see it but not edit it', async () => {
    const res = await api.patch(`/api/admin/issues/${issueId}/assign`).set(bearer(admin.token)).send({ assignedTo: user2.id });
    expect(res.status).toBe(200);
    expect(res.body.data.issue.assignedTo.name).toBe('Ravi Kumar');

    expect((await api.get(`/api/issues/${issueId}`).set(bearer(user2.token))).status).toBe(200);
    const list = await api.get('/api/issues').set(bearer(user2.token));
    expect(list.body.data.issues).toHaveLength(1);
    expect((await api.put(`/api/issues/${issueId}`).set(bearer(user2.token)).send({ title: 'Changed by assignee' })).status).toBe(403);
  });

  it('validates assignment input: bad id 400, unknown user 404, null unassigns', async () => {
    const bad = await api.patch(`/api/admin/issues/${issueId}/assign`).set(bearer(admin.token)).send({ assignedTo: 'abc' });
    const unknown = await api.patch(`/api/admin/issues/${issueId}/assign`).set(bearer(admin.token)).send({ assignedTo: new mongoose.Types.ObjectId() });
    const clear = await api.patch(`/api/admin/issues/${issueId}/assign`).set(bearer(admin.token)).send({ assignedTo: null });
    expect(bad.status).toBe(400);
    expect(unknown.status).toBe(404);
    expect(clear.status).toBe(200);
    expect(clear.body.data.issue.assignedTo).toBeNull();
  });

  it('updates priority and rejects invalid priority and status values', async () => {
    const ok = await api.patch(`/api/admin/issues/${issueId}/priority`).set(bearer(admin.token)).send({ priority: 'Critical' });
    const badPriority = await api.patch(`/api/admin/issues/${issueId}/priority`).set(bearer(admin.token)).send({ priority: 'Urgent' });
    const badStatus = await api.patch(`/api/admin/issues/${issueId}/status`).set(bearer(admin.token)).send({ status: 'Done' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.issue.priority).toBe('Critical');
    expect(badPriority.status).toBe(400);
    expect(badStatus.status).toBe(400);
  });
});

describe('Resolution-time business logic', () => {
  const setStatus = (status) =>
    api.patch(`/api/admin/issues/${issueId}/status`).set(bearer(admin.token)).send({ status });

  it('moving to In Progress leaves resolution fields empty', async () => {
    const res = await setStatus('In Progress');
    expect(res.status).toBe(200);
    expect(res.body.data.issue.resolvedAt).toBeNull();
    expect(res.body.data.issue.resolutionTime).toBeNull();
  });

  it('resolving records resolvedAt and the duration in minutes since createdAt', async () => {
    // Pretend the issue was created 90 minutes ago
    await Issue.collection.updateOne({ _id: new mongoose.Types.ObjectId(issueId) }, { $set: { createdAt: new Date(Date.now() - 90 * 60000) } });
    const res = await setStatus('Resolved');
    expect(res.status).toBe(200);
    expect(res.body.data.issue.resolvedAt).toBeTruthy();
    expect(res.body.data.issue.resolutionTime).toBeCloseTo(90, 0);
  });

  it('resolving again does not change the recorded values', async () => {
    const before = (await Issue.findById(issueId)).resolvedAt.toISOString();
    const res = await setStatus('Resolved');
    expect(res.body.data.issue.resolvedAt).toBe(before);
  });

  it('a resolved issue can no longer be edited by its owner (403)', async () => {
    const res = await api.put(`/api/issues/${issueId}`).set(bearer(user.token)).send({ title: 'Too late to edit' });
    expect(res.status).toBe(403);
  });

  it('reopening clears resolvedAt and resolutionTime', async () => {
    const res = await setStatus('Open');
    expect(res.body.data.issue.status).toBe('Open');
    expect(res.body.data.issue.resolvedAt).toBeNull();
    expect(res.body.data.issue.resolutionTime).toBeNull();
  });

  it('resolving after a reopen calculates a fresh duration', async () => {
    const res = await setStatus('Resolved');
    expect(res.body.data.issue.resolutionTime).toBeCloseTo(90, 0);
  });
});

describe('Analytics', () => {
  it('admin analytics match the real database values', async () => {
    const res = await api.get('/api/admin/analytics').set(bearer(admin.token));
    expect(res.status).toBe(200);
    const d = res.body.data;

    expect(d.total).toBe(await Issue.countDocuments());
    expect(d.open).toBe(await Issue.countDocuments({ status: 'Open' }));
    expect(d.inProgress).toBe(await Issue.countDocuments({ status: 'In Progress' }));
    expect(d.resolved).toBe(await Issue.countDocuments({ status: 'Resolved' }));
    expect(d.critical).toBe(await Issue.countDocuments({ priority: 'Critical' }));
    expect(d.open + d.inProgress + d.resolved).toBe(d.total);

    const resolved = await Issue.find({ status: 'Resolved', resolutionTime: { $ne: null } });
    const expectedAvg = resolved.reduce((sum, i) => sum + i.resolutionTime, 0) / resolved.length;
    expect(d.avgResolutionTime).toBeCloseTo(expectedAvg, 1);
    expect(d.recent.length).toBeLessThanOrEqual(5);
  });

  it("user analytics only count that user's issues, and an empty state is all zeros", async () => {
    const mine = await api.get('/api/issues/stats').set(bearer(user.token));
    expect(mine.body.data.total).toBe(await Issue.countDocuments({ createdBy: user.id }));

    const brandNew = await signup('Empty Person', 'empty@test.com');
    const empty = await api.get('/api/issues/stats').set(bearer(brandNew.token));
    expect(empty.body.data).toMatchObject({ total: 0, open: 0, inProgress: 0, resolved: 0, critical: 0, avgResolutionTime: 0 });
    expect(empty.body.data.recent).toEqual([]);
  });
});

describe('Edit and delete rules', () => {
  it('owner can edit an open issue', async () => {
    const created = await api.post('/api/issues').set(bearer(user.token)).send(goodIssue);
    const id = created.body.data.issue._id;
    const res = await api.put(`/api/issues/${id}`).set(bearer(user.token)).send({ title: 'Updated title', status: 'Resolved' });
    expect(res.status).toBe(200);
    expect(res.body.data.issue.title).toBe('Updated title');
    expect(res.body.data.issue.status).toBe('Open'); // status cannot be changed through this endpoint
  });

  it('owner can delete an open issue; it is then gone (404)', async () => {
    const created = await api.post('/api/issues').set(bearer(user.token)).send(goodIssue);
    const id = created.body.data.issue._id;
    expect((await api.delete(`/api/issues/${id}`).set(bearer(user.token))).status).toBe(200);
    expect((await api.get(`/api/issues/${id}`).set(bearer(user.token))).status).toBe(404);
  });

  it('owner cannot delete a resolved issue, but an admin can', async () => {
    expect((await api.delete(`/api/issues/${issueId}`).set(bearer(user.token))).status).toBe(403);
    expect((await api.delete(`/api/issues/${issueId}`).set(bearer(admin.token))).status).toBe(200);
  });
});

describe('General error handling', () => {
  it('health check works', async () => {
    expect((await api.get('/api/health')).body.success).toBe(true);
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await api.get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for malformed JSON and 413 for oversized bodies, never a stack trace', async () => {
    const bad = await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(bad.status).toBe(400);
    expect(bad.body.stack).toBeUndefined();

    const big = await api.post('/api/auth/register').send({ name: 'a'.repeat(20000) });
    expect(big.status).toBe(413);
  });
});
