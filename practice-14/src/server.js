import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';

let pool;
let server;
let logger;

try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();
  server = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    logger,
    releaseVersion: config.releaseVersion,
  }).listen(config.port, config.host, () => {
    logger.info('startup', {
      host: config.host,
      port: config.port,
      environment: config.environment,
      version: config.releaseVersion,
    });
  });
  server.on('error', (error) => {
    logger.error('server_error', {
      code: error.code ?? null,
      message: error.code === 'EADDRINUSE' ? `Порт ${config.port} занят.` : error.message,
    });
    process.exitCode = 1;
  });
  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      // exitCode вместо process.exit: естественный выход даёт записать итоговый лог.
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
          server.closeAllConnections?.();
        });
    });
  }
} catch (error) {
  if (logger) {
    logger.error('startup_failed', { message: error.message });
  } else {
    console.error(`API не запущен: ${error.message}`);
  }
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
