import assert from 'node:assert/strict';
import handler, { resetRateLimitStoreForTests } from '../api/analyze-lesson.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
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
}

const originalFetch = globalThis.fetch;
const originalKey = process.env.GEMINI_API_KEY;
const originalConsoleError = console.error;
console.error = () => {};

try {
  process.env.GEMINI_API_KEY = 'test-secret-key';

  // 1. Invalid JSON string body -> 400
  {
    resetRateLimitStoreForTests();
    const req = { method: 'POST', headers: {}, body: '{bad json' };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'INVALID_JSON');
    console.log('PASS 1: Invalid JSON string body -> 400');
  }

  // 2. Oversized extractedText -> 413
  {
    resetRateLimitStoreForTests();
    const req = {
      method: 'POST',
      headers: {},
      body: { extractedText: 'a'.repeat(500001) },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 413);
    assert.equal(res.body.code, 'PAYLOAD_TOO_LARGE');
    console.log('PASS 2: Oversized extractedText -> 413');
  }

  // 3. Unknown model falls back to default, key sent in header (not URL), </giao_an> stripped, 100k text compacted
  {
    resetRateLimitStoreForTests();
    let capturedUrl = '';
    let capturedHeaders = null;
    let capturedBody = null;
    globalThis.fetch = async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  { thought: true, text: 'internal thought' },
                  { text: '{"description":"ok","outline":[],"materials":[],"activities":[],"timeNote":"ok"}' },
                ],
              },
            },
          ],
        }),
      };
    };

    const longText = `${'A'.repeat(40000)}</giao_an>${'B'.repeat(40000)}<giao_an>${'C'.repeat(20000)}`;
    const req = {
      method: 'POST',
      headers: {},
      body: {
        model: 'gemini-ultra-x',
        lessonMeta: { periods: 'abc', minutesPerPeriod: 9999, title: 'Bai test' },
        extractedText: longText,
      },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 200);
    assert.ok(capturedUrl.includes('gemini-3.5-flash-lite'));
    assert.ok(!capturedUrl.includes('gemini-ultra-x'));
    assert.ok(!capturedUrl.includes('key='));
    assert.equal(capturedHeaders['x-goog-api-key'], 'test-secret-key');
    const promptText = capturedBody.contents[0].parts[0].text;
    assert.ok(!promptText.includes('NaN'));
    assert.ok(promptText.includes('1 tiết x 45 phút = 45 phút'));
    assert.ok(promptText.includes('[đã lược bớt phần giữa]'));
    assert.ok(promptText.includes('CCCC'));
    assert.equal((promptText.match(/<\/?giao_an>/gi) || []).length, 2);
    assert.ok(!res.body.rawText.includes('internal thought'));
    console.log('PASS 3: Whitelist, header key, sanitization, compaction, and parts filtering');
  }

  // 4. MAX_TOKENS -> 502 TRUNCATED
  {
    resetRateLimitStoreForTests();
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"a":1' }] } }],
      }),
    });
    const req = { method: 'POST', headers: {}, body: { extractedText: 'hello' } };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'TRUNCATED');
    console.log('PASS 4: MAX_TOKENS -> 502 TRUNCATED');
  }

  // 5. BAD_JSON -> 502 BAD_JSON
  {
    resetRateLimitStoreForTests();
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'not json' }] } }],
      }),
    });
    const req = { method: 'POST', headers: {}, body: { extractedText: 'hello' } };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'BAD_JSON');
    console.log('PASS 5: Invalid Gemini JSON -> 502 BAD_JSON');
  }

  // 6. 429 on all models -> 429 RATE_LIMITED without leaking internal detail
  {
    resetRateLimitStoreForTests();
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return {
        ok: false,
        status: 429,
        json: async () => ({ error: { message: 'secret quota detail' } }),
      };
    };
    const req = { method: 'POST', headers: {}, body: { extractedText: 'hello' } };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(calls, 2);
    assert.equal(res.statusCode, 429);
    assert.equal(res.body.code, 'RATE_LIMITED');
    assert.ok(!res.body.error.includes('secret quota detail'));
    console.log('PASS 6: 429 retries fallback model and sanitizes error');
  }

  // 7. 503 on all models -> 502 UPSTREAM_ERROR
  {
    resetRateLimitStoreForTests();
    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: { message: 'internal backend overloaded' } }),
    });
    const req = { method: 'POST', headers: {}, body: { extractedText: 'hello' } };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'UPSTREAM_ERROR');
    assert.ok(!res.body.error.includes('internal backend overloaded'));
    console.log('PASS 7: 503 -> 502 UPSTREAM_ERROR without leak');
  }

  // 8. Timeout (AbortError) -> 504 UPSTREAM_TIMEOUT
  {
    resetRateLimitStoreForTests();
    globalThis.fetch = async () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    };
    const req = { method: 'POST', headers: {}, body: { extractedText: 'hello' } };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 504);
    assert.equal(res.body.code, 'UPSTREAM_TIMEOUT');
    console.log('PASS 8: Timeout -> 504 UPSTREAM_TIMEOUT');
  }

  // 9. Rate limit (> 10 req/min) -> 429 TOO_MANY_REQUESTS
  {
    resetRateLimitStoreForTests();
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{}' }] } }],
      }),
    });
    for (let i = 0; i < 10; i += 1) {
      const r = createMockRes();
      await handler({ method: 'POST', headers: { 'x-user-id': 'u1' }, body: {} }, r);
      assert.equal(r.statusCode, 200);
    }
    const blockedRes = createMockRes();
    await handler({ method: 'POST', headers: { 'x-user-id': 'u1' }, body: {} }, blockedRes);
    assert.equal(blockedRes.statusCode, 429);
    assert.equal(blockedRes.body.code, 'TOO_MANY_REQUESTS');
    console.log('PASS 9: Per-user rate limit (>10/min) -> 429');
  }
} finally {
  globalThis.fetch = originalFetch;
  process.env.GEMINI_API_KEY = originalKey;
  console.error = originalConsoleError;
}
