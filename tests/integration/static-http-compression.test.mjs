import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { gunzipSync } from 'node:zlib';
import { test, before, after } from 'node:test';
import { createServer } from '../../server.js';

let server;
let port;
before(async () => {
  server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
});
after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

function request(path, encoding, method = 'GET') {
  return new Promise((resolve, reject) => {
    const headers = encoding == null ? {} : { 'Accept-Encoding': encoding };
    const req = http.request({ hostname: '127.0.0.1', port, path, headers, method }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks),
      }));
      response.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

for (const path of ['/index.html?lang=en', '/packing.html?lang=pl', '/vip.html?lang=en',
  '/assets/css/components.css', '/js/i18n.js', '/translations/en.json']) {
  test(`compresses static ${path} losslessly and preserves cache/security headers`, async () => {
    const plain = await request(path, 'identity');
    const compressed = await request(path, 'gzip, deflate, br');
    assert.equal(plain.status, 200);
    assert.equal(compressed.status, 200);
    assert.equal(plain.headers['content-encoding'], undefined);
    assert.equal(compressed.headers['content-encoding'], 'gzip');
    assert.equal(compressed.headers.vary, 'Accept-Encoding');
    assert.equal(plain.headers.vary, 'Accept-Encoding');
    assert.deepEqual(gunzipSync(compressed.body), plain.body);
    assert.ok(compressed.body.length < plain.body.length);
    assert.equal(Number(compressed.headers['content-length']), compressed.body.length);
    for (const name of ['content-type', 'cache-control', 'content-security-policy', 'x-content-type-options']) {
      assert.equal(compressed.headers[name], plain.headers[name]);
      assert.ok(compressed.headers[name]);
    }
    const head = await request(path, 'gzip', 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(head.headers['content-encoding'], 'gzip');
    assert.equal(head.headers['content-length'], compressed.headers['content-length']);
    assert.equal(head.body.length, 0);
  });
}

test('respects explicit refusal and wildcard negotiation without changing binary assets or API health', async () => {
  const path = '/assets/css/components.css';
  for (const encoding of [null, 'br', 'gzip;q=0, *;q=1', 'gzip;q=bogus']) {
    const response = await request(path, encoding);
    assert.equal(response.status, 200);
    assert.equal(response.headers['content-encoding'], undefined);
    assert.equal(response.headers.vary, 'Accept-Encoding');
  }
  for (const encoding of ['gzip;q=0.5', '*;q=0.7']) {
    const response = await request(path, encoding);
    assert.equal(response.status, 200);
    assert.equal(response.headers['content-encoding'], 'gzip');
  }
  const image = await request('/assets/cyprus_logo-1000x1054.png', 'gzip');
  assert.equal(image.status, 200);
  assert.equal(image.headers['content-encoding'], undefined);
  const health = await request('/health', 'gzip');
  assert.equal(health.status, 200);
  assert.equal(health.headers['content-encoding'], undefined);
  assert.deepEqual(JSON.parse(health.body.toString()), {status: 'ok'});
});
