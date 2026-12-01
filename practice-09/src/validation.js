import { ApiError } from './errors.js';
export function parsePositiveId(raw) {
  return typeof raw === 'string' && /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : null;
}
export function parseFilters(searchParams) {
  const result = { completed: null, priority: null, categoryId: null, q: '' };
  const seen = new Set();
  const fail = () => { throw new ApiError(400, 'INVALID_QUERY', 'Некорректные параметры фильтрации.'); };
  for (const [key, value] of searchParams) {
    if (!Object.hasOwn(result, key) || seen.has(key)) fail();
    seen.add(key);
    if (key === 'completed') {
      if (value !== 'true' && value !== 'false') fail();
      result.completed = value === 'true';
    } else if (key === 'priority') {
      if (!['low', 'medium', 'high'].includes(value)) fail();
      result.priority = value;
    } else if (key === 'categoryId') {
      result.categoryId = parsePositiveId(value);
      if (result.categoryId === null) fail();
    } else {
      result.q = value.trim();
      if (result.q.length > 100) fail();
    }
  }
  return result;
}
