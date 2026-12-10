import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const base = { DATABASE_URL: 'postgresql://user:secret@127.0.0.1:5432/test' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig(base).host, '127.0.0.1');
  assert.equal(readConfig({ ...base, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const API_HOST of ['', '   ', 'bad host', 'a'.repeat(256)]) {
    assert.throws(() => readConfig({ ...base, API_HOST }), /API_HOST/, JSON.stringify(API_HOST));
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig(base);
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');
  const explicit = readConfig({
    ...base,
    NODE_ENV: 'production',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0',
  });
  assert.equal(explicit.environment, 'production');
  assert.equal(explicit.logLevel, 'warn');
  assert.equal(explicit.releaseVersion, '1.0.0');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(() => readConfig({ ...base, NODE_ENV: 'staging' }), /NODE_ENV/);
  assert.throws(() => readConfig({ ...base, LOG_LEVEL: 'trace' }), /LOG_LEVEL/);
  for (const RELEASE_VERSION of ['', 'bad version!', 'v'.repeat(65)]) {
    assert.throws(
      () => readConfig({ ...base, RELEASE_VERSION }),
      /RELEASE_VERSION/,
      JSON.stringify(RELEASE_VERSION),
    );
  }
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () => readConfig({ ...base, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /production/,
  );
  assert.equal(
    readConfig({ ...base, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'false' }).enableDebugReset,
    false,
  );
  assert.equal(
    readConfig({ ...base, NODE_ENV: 'development', ENABLE_DEBUG_RESET: 'true' }).enableDebugReset,
    true,
  );
});
