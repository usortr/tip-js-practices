import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function fakeResources() {
  const order = [];
  const server = {
    close(callback) {
      order.push('server.close');
      callback();
    },
  };
  const pool = {
    async end() {
      order.push('pool.end');
    },
  };
  const events = [];
  const logger = {
    info: (event, fields) => events.push({ level: 'info', event, ...fields }),
    error: (event, fields) => events.push({ level: 'error', event, ...fields }),
  };
  return { order, server, pool, events, logger };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const { order, server, pool, events, logger } = fakeResources();
  const shutdown = createShutdown({ server, pool, logger });
  await shutdown('SIGTERM');
  assert.deepEqual(order, ['server.close', 'pool.end']);
  assert.equal(events.length, 1);
  assert.equal(events[0].event, 'shutdown_complete');
  assert.equal(events[0].signal, 'SIGTERM');
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  const { order, server, pool, logger } = fakeResources();
  const shutdown = createShutdown({ server, pool, logger });
  const first = shutdown('SIGTERM');
  const second = shutdown('SIGINT');
  assert.equal(first, second);
  await first;
  assert.deepEqual(order, ['server.close', 'pool.end']);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const events = [];
  const logger = {
    info: (event, fields) => events.push({ level: 'info', event, ...fields }),
    error: (event, fields) => events.push({ level: 'error', event, ...fields }),
  };
  const server = { close: () => {} };
  const pool = { end: async () => {} };
  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 30 });
  await assert.rejects(() => shutdown('SIGTERM'), /таймаут/i);
  assert.equal(events.length, 1);
  assert.equal(events[0].event, 'shutdown_failed');
  assert.equal(events[0].signal, 'SIGTERM');
});
