const os = require('os');
const path = require('path');
process.env.JWT_SECRET = 'test-secret';
process.env.UPLOAD_DIR = path.join(os.tmpdir(), 'flowsign-test-uploads');

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let mongod;
const pdf = Buffer.from('%PDF-1.4\n%test\n');
const tokens = {};
const ids = {};

const register = async (key, role) => {
  const res = await request(app).post('/api/auth/register').send({
    name: key, email: `${key}@test.com`, password: 'secret123', role,
  });
  tokens[key] = res.body.token;
  ids[key] = res.body.user.id;
  return res;
};
const auth = (key) => ({ Authorization: `Bearer ${tokens[key]}` });
const submitDoc = (owner, approver, submit = 'true') =>
  request(app).post('/api/documents').set(auth(owner))
    .field('title', 'Purchase Request').field('approverId', ids[approver]).field('submit', submit)
    .attach('file', pdf, { filename: 'req.pdf', contentType: 'application/pdf' });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await register('emp', 'employee');
  await register('mgr', 'manager');
  await register('mgr2', 'manager');
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Authentication', () => {
  test('registered user can log in', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'emp@test.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
  test('wrong password is rejected', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'emp@test.com', password: 'nope' });
    expect(res.status).toBe(401);
  });
  test('duplicate email is rejected', async () => {
    expect((await register('emp', 'employee')).status).toBe(409);
  });
  test('protected API rejects requests without a token', async () => {
    expect((await request(app).get('/api/documents')).status).toBe(401);
  });
});

describe('Document workflow', () => {
  let docId;

  test('employee submits a PDF', async () => {
    const res = await submitDoc('emp', 'mgr');
    expect(res.status).toBe(201);
    expect(res.body.document.status).toBe('pending');
    docId = res.body.document._id;
  });
  test('non-PDF upload is rejected', async () => {
    const res = await request(app).post('/api/documents').set(auth('emp'))
      .field('title', 'Bad').field('approverId', ids.mgr)
      .attach('file', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });
  test('oversized upload is rejected', async () => {
    const res = await request(app).post('/api/documents').set(auth('emp'))
      .field('title', 'Big').field('approverId', ids.mgr)
      .attach('file', Buffer.alloc(6 * 1024 * 1024), { filename: 'big.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(400);
  });
  test('employee sees own documents; manager sees it as pending', async () => {
    expect((await request(app).get('/api/documents').set(auth('emp'))).body.documents).toHaveLength(1);
    const res = await request(app).get('/api/documents?assigned=true').set(auth('mgr'));
    expect(res.body.documents).toHaveLength(1);
  });
  test('employee cannot approve (role check)', async () => {
    expect((await request(app).patch(`/api/documents/${docId}/approve`).set(auth('emp'))).status).toBe(403);
  });
  test('another manager cannot approve a document not assigned to them', async () => {
    expect((await request(app).patch(`/api/documents/${docId}/approve`).set(auth('mgr2'))).status).toBe(403);
  });
  test('reject requires a comment', async () => {
    expect((await request(app).patch(`/api/documents/${docId}/reject`).set(auth('mgr'))).status).toBe(400);
  });
  test('assigned manager approves and history is stored', async () => {
    const res = await request(app).patch(`/api/documents/${docId}/approve`).set(auth('mgr')).send({ comment: 'Looks good' });
    expect(res.status).toBe(200);
    expect(res.body.document.status).toBe('approved');
    const hist = await request(app).get(`/api/documents/${docId}/history`).set(auth('emp'));
    expect(hist.body.history.map((h) => h.action)).toEqual(['created', 'submitted', 'approved']);
  });
  test('approved document cannot be edited, deleted or re-approved', async () => {
    expect((await request(app).put(`/api/documents/${docId}`).set(auth('emp')).field('title', 'x')).status).toBe(400);
    expect((await request(app).delete(`/api/documents/${docId}`).set(auth('emp'))).status).toBe(400);
    expect((await request(app).patch(`/api/documents/${docId}/approve`).set(auth('mgr'))).status).toBe(400);
  });
  test('manager can reject with a comment', async () => {
    const id = (await submitDoc('emp', 'mgr')).body.document._id;
    const res = await request(app).patch(`/api/documents/${id}/reject`).set(auth('mgr')).send({ comment: 'Missing quote' });
    expect(res.body.document.status).toBe('rejected');
  });
  test('manager cannot approve their own document', async () => {
    const id = (await submitDoc('mgr', 'mgr2')).body.document._id;
    // mgr2 is assigned and may approve, but mgr (owner) may not review it
    expect((await request(app).patch(`/api/documents/${id}/approve`).set(auth('mgr'))).status).toBe(403);
  });
  test('draft can be edited, submitted, and deleted only while draft', async () => {
    const id = (await submitDoc('emp', 'mgr', 'false')).body.document._id;
    expect((await request(app).put(`/api/documents/${id}`).set(auth('emp')).field('title', 'New title')).body.document.title).toBe('New title');
    expect((await request(app).patch(`/api/documents/${id}/submit`).set(auth('emp'))).body.document.status).toBe('pending');
    expect((await request(app).delete(`/api/documents/${id}`).set(auth('emp'))).status).toBe(400);
  });
  test('unrelated user cannot view a document', async () => {
    const id = (await submitDoc('emp', 'mgr')).body.document._id;
    expect((await request(app).get(`/api/documents/${id}`).set(auth('mgr2'))).status).toBe(403);
  });
  test('search and status filters work', async () => {
    const res = await request(app).get('/api/documents?q=purchase&status=approved').set(auth('emp'));
    expect(res.body.documents).toHaveLength(1);
  });
});
