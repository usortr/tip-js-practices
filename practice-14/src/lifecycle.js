export function createShutdown({ server, pool, logger, timeoutMs = 10000 } = {}) {
  let pending = null;
  return function shutdown(signal) {
    if (pending) {
      return pending;
    }
    pending = (async () => {
      let timer;
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Завершение превысило таймаут ${timeoutMs} мс.`)),
          timeoutMs,
        );
      });
      const closeResources = async () => {
        if (server) {
          await new Promise((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
          });
        }
        if (pool) {
          await pool.end();
        }
      };
      try {
        await Promise.race([closeResources(), deadline]);
        logger?.info('shutdown_complete', { signal });
      } catch (error) {
        logger?.error('shutdown_failed', { signal, message: error.message });
        throw error;
      } finally {
        clearTimeout(timer);
      }
    })();
    return pending;
  };
}
