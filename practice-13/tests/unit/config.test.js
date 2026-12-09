import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  const config = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(config, {
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует безопасные значения по умолчанию', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.port, 5505);
  assert.equal(config.enableDebugReset, false);
});

test('readConfig отклоняет отсутствие DATABASE_URL и строку из пробелов', () => {
  for (const env of [{}, { DATABASE_URL: '' }, { DATABASE_URL: '   ' }]) {
    assert.throws(() => readConfig(env), /DATABASE_URL/);
  }
});

test('readConfig отклоняет порт вне диапазона и нечисловой порт', () => {
  const base = { DATABASE_URL: 'postgresql://user:supersecret@127.0.0.1:5432/test' };
  for (const API_PORT of ['0', '1023', '65536', 'abc', '55.5', '']) {
    assert.throws(
      () => readConfig({ ...base, API_PORT }),
      (error) => /API_PORT/.test(error.message) && !error.message.includes('supersecret'),
      API_PORT,
    );
  }
  assert.equal(readConfig({ ...base, API_PORT: '1024' }).port, 1024);
  assert.equal(readConfig({ ...base, API_PORT: '65535' }).port, 65535);
});

test('readConfig принимает только true или false для ENABLE_DEBUG_RESET', () => {
  const base = { DATABASE_URL: 'postgresql://example' };
  assert.equal(readConfig({ ...base, ENABLE_DEBUG_RESET: 'true' }).enableDebugReset, true);
  assert.equal(readConfig({ ...base, ENABLE_DEBUG_RESET: 'false' }).enableDebugReset, false);
  for (const value of ['1', 'yes', 'TRUE', '']) {
    assert.throws(
      () => readConfig({ ...base, ENABLE_DEBUG_RESET: value }),
      /ENABLE_DEBUG_RESET/,
      value,
    );
  }
});
