import { randomUUID } from 'node:crypto';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const REDACTED_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value !== null && typeof value === 'object') {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = REDACTED_KEYS.has(key.toLowerCase()) ? '[REDACTED]' : redact(item);
    }
    return result;
  }
  return value;
}

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date(),
} = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;
  function write(eventLevel, event, fields = {}) {
    if (LEVELS[eventLevel] < threshold) {
      return;
    }
    const record = redact({
      timestamp: clock().toISOString(),
      level: eventLevel,
      event,
      ...fields,
    });
    output.write(`${JSON.stringify(record)}\n`);
  }
  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
} = {}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const startedAt = clock();
    res.set('X-Request-Id', requestId);
    res.on('finish', () => {
      logger.info('http_request', {
        requestId,
        method: req.method,
        // req.path не содержит query string с пользовательскими данными.
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round((clock() - startedAt) * 10) / 10,
      });
    });
    next();
  };
}
