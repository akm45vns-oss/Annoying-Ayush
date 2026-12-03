import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('Vite serves JSON speech-to-text status and forwards POSTs to the STT handler', async (t) => {
  const server = await createServer({
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] }
  });
  t.after(() => server.close());
  await server.listen();
  const endpoint = `http://127.0.0.1:${server.httpServer.address().port}/api/stt`;

  const status = await fetch(`${endpoint}?check=1`);
  assert.equal(status.status, 200);
  assert.match(status.headers.get('content-type'), /application\/json/);
  const readiness = await status.json();
  assert.equal(readiness.status, 'ready');
  assert.equal(typeof readiness.configured, 'boolean');

  const invalid = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'audio/webm' } });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).ok, false);
});
