import assert from 'node:assert/strict';
import handler from '../api/submit-lesson.js';
import { NDA_VERSION } from '../src/constants/ndaConfig.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
}

// 1. Reject when ndaAccepted is missing
{
  const req = { method: 'POST', headers: {}, body: { ndaVersion: NDA_VERSION } };
  const res = createMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, 'NDA_REQUIRED');
  console.log('PASS 1: Missing ndaAccepted rejected with 400');
}

// 2. Reject when ndaAccepted is false
{
  const req = {
    method: 'POST',
    headers: {},
    body: { ndaAccepted: false, ndaVersion: NDA_VERSION },
  };
  const res = createMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, 'NDA_REQUIRED');
  console.log('PASS 2: ndaAccepted=false rejected with 400');
}

// 3. Reject when ndaVersion is invalid
{
  const req = {
    method: 'POST',
    headers: {},
    body: { ndaAccepted: true, ndaVersion: 'v0.0' },
  };
  const res = createMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, 'INVALID_NDA_VERSION');
  console.log('PASS 3: Invalid ndaVersion rejected with 400');
}

// 4. Accept when ndaAccepted=true & ndaVersion matches, recording userId + server timestamp
{
  const req = {
    method: 'POST',
    headers: { 'x-user-id': 'gv-001' },
    body: {
      ndaAccepted: true,
      ndaVersion: NDA_VERSION,
      lessonMeta: { title: 'Bài dạy mẫu' },
    },
  };
  const res = createMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.ndaConsent.userId, 'gv-001');
  assert.equal(res.body.ndaConsent.ndaAccepted, true);
  assert.equal(res.body.ndaConsent.ndaVersion, NDA_VERSION);
  assert.ok(Date.parse(res.body.ndaConsent.ndaAcceptedAt) > 0);
  console.log('PASS 4: Valid NDA submission accepted with server timestamp & userId');
}
