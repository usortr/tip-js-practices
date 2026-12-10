import { Router } from 'express';

// Вариант 3: readiness ограничен по времени; зависший ping даёт 503, а не вечное ожидание.
function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Превышено время readiness-проверки.')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createHealthRouter({
  store,
  releaseVersion = '0.0.0-local',
  readinessTimeoutMs = 2000,
} = {}) {
  const router = Router();
  // Liveness не обращается к PostgreSQL: отказ базы не требует перезапуска процесса.
  router.get('/live', (req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (req, res) => {
    let ready;
    try {
      ready = (await withTimeout(store.ping(), readinessTimeoutMs)) === true;
    } catch {
      ready = false;
    }
    if (ready) {
      return res.json({ status: 'ready', version: releaseVersion });
    }
    res.status(503).json({ status: 'not_ready', version: releaseVersion });
  });
  return router;
}
