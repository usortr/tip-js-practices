import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApi(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const store = createFakeStore();
  for (const name of ['ping', 'getTask', 'listTasks', 'listCategories']) {
    store[name] = async () => {
      throw new Error('Обращение к базе запрещено в liveness');
    };
  }
  await withApi({ store }, async (origin) => {
    const answer = await request(origin, '/health/live');
    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  await withApi({ store: createFakeStore(), releaseVersion: '1.0.0' }, async (origin) => {
    const answer = await request(origin, '/health/ready');
    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { status: 'ready', version: '1.0.0' });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = {
    ...createFakeStore(),
    async ping() {
      throw Object.assign(new Error('password=secret connection terminated'), { code: '08006' });
    },
  };
  await withApi({ store, releaseVersion: '1.0.0' }, async (origin) => {
    const answer = await request(origin, '/health/ready');
    assert.equal(answer.response.status, 503);
    assert.deepEqual(answer.body, { status: 'not_ready', version: '1.0.0' });
    assert.doesNotMatch(JSON.stringify(answer.body), /secret|08006|connection terminated/);
  });
});

test('вариант 3: зависший ping переводит readiness в 503 за ограниченное время', async () => {
  const store = { ...createFakeStore(), ping: () => new Promise(() => {}) };
  await withApi({ store, releaseVersion: '1.0.0', readinessTimeoutMs: 50 }, async (origin) => {
    const startedAt = Date.now();
    const answer = await request(origin, '/health/ready');
    const elapsed = Date.now() - startedAt;
    assert.equal(answer.response.status, 503);
    assert.deepEqual(answer.body, { status: 'not_ready', version: '1.0.0' });
    assert.ok(elapsed < 2000, `readiness ответил за ${elapsed} мс, а не завис`);
  });
});
