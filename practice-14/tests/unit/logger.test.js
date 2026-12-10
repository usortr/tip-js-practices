import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function captureOutput() {
  const lines = [];
  return { lines, write: (line) => lines.push(line) };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const output = captureOutput();
  const logger = createLogger({
    level: 'debug',
    output,
    clock: () => new Date('2026-12-09T10:00:00.000Z'),
  });
  logger.info('test_event', { requestId: 'r-1', value: 42 });
  assert.equal(output.lines.length, 1);
  assert.ok(output.lines[0].endsWith('\n'));
  assert.equal(output.lines[0].indexOf('\n'), output.lines[0].length - 1);
  const record = JSON.parse(output.lines[0]);
  assert.deepEqual(record, {
    timestamp: '2026-12-09T10:00:00.000Z',
    level: 'info',
    event: 'test_event',
    requestId: 'r-1',
    value: 42,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const output = captureOutput();
  const logger = createLogger({ level: 'warn', output });
  logger.debug('ignored_debug');
  logger.info('ignored_info');
  logger.warn('kept_warn');
  logger.error('kept_error');
  assert.equal(output.lines.length, 2);
  assert.deepEqual(
    output.lines.map((line) => JSON.parse(line).event),
    ['kept_warn', 'kept_error'],
  );
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const output = captureOutput();
  const logger = createLogger({ level: 'debug', output });
  logger.info('secret_event', {
    password: 'p1',
    Authorization: 'Bearer token',
    COOKIE: 'session=abc',
    connectionString: 'postgresql://user:pass@host/db',
    nested: { Password: 'p2', safe: 'ok', deeper: [{ cookie: 'c' }] },
  });
  const record = JSON.parse(output.lines[0]);
  assert.equal(record.password, '[REDACTED]');
  assert.equal(record.Authorization, '[REDACTED]');
  assert.equal(record.COOKIE, '[REDACTED]');
  assert.equal(record.connectionString, '[REDACTED]');
  assert.equal(record.nested.Password, '[REDACTED]');
  assert.equal(record.nested.safe, 'ok');
  assert.equal(record.nested.deeper[0].cookie, '[REDACTED]');
  assert.doesNotMatch(output.lines[0], /p1|p2|Bearer token|session=abc|user:pass/);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const output = captureOutput();
  const logger = createLogger({ level: 'debug', output });
  const ticks = [100, 104.2];
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'req-42',
    clock: () => ticks.shift(),
  });
  const req = { method: 'GET', path: '/api/tasks', url: '/api/tasks?q=secret' };
  const res = new EventEmitter();
  res.statusCode = 200;
  res.headers = {};
  res.set = (name, value) => {
    res.headers[name] = value;
  };
  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(res.headers['X-Request-Id'], 'req-42');
  assert.equal(output.lines.length, 0);
  res.emit('finish');
  assert.equal(output.lines.length, 1);
  const record = JSON.parse(output.lines[0]);
  assert.equal(record.event, 'http_request');
  assert.equal(record.requestId, 'req-42');
  assert.equal(record.method, 'GET');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 200);
  assert.equal(record.durationMs, 4.2);
  assert.doesNotMatch(output.lines[0], /secret/);
});
