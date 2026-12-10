const ENVIRONMENTS = new Set(['development', 'test', 'production']);
const LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

function parseHost(raw) {
  const host = raw ?? '127.0.0.1';
  if (typeof host !== 'string' || host.length < 1 || host.length > 255 || /\s/.test(host)) {
    throw new Error('API_HOST должен быть непустой строкой без пробелов, не длиннее 255.');
  }
  return host;
}

function parseEnum(raw, name, allowed, fallback) {
  const value = raw ?? fallback;
  if (!allowed.has(value)) {
    throw new Error(`${name} должен быть одним из: ${[...allowed].join(', ')}.`);
  }
  return value;
}

function parseReleaseVersion(raw) {
  const value = raw ?? '0.0.0-local';
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(value)) {
    throw new Error('RELEASE_VERSION: 1–64 символа, только буквы, цифры, ., _, -.');
  }
  return value;
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const environment = parseEnum(env.NODE_ENV, 'NODE_ENV', ENVIRONMENTS, 'development');
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  if (environment === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET=true запрещён в production.');
  }
  return {
    host: parseHost(env.API_HOST),
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset,
    environment,
    logLevel: parseEnum(env.LOG_LEVEL, 'LOG_LEVEL', LOG_LEVELS, 'info'),
    releaseVersion: parseReleaseVersion(env.RELEASE_VERSION),
  };
}
