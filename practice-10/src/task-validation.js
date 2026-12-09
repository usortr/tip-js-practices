import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const EDITABLE = ['title', 'priority', 'categoryId', 'completed'];

// categoryIds — Set существующих id категорий.
// Возвращает новый объект только с нормализованными разрешёнными полями.
export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', {
      body: 'Тело запроса должно быть JSON-объектом.',
    });
  }
  const details = Object.create(null);
  const allowed = partial ? EDITABLE : ['title', 'priority', 'categoryId'];
  const keys = Object.keys(value);
  for (const key of keys) {
    if (!allowed.includes(key)) details[key] = 'Поле запрещено или не поддерживается.';
  }
  if (partial && !keys.some(key => allowed.includes(key))) {
    details.body = 'Нужно передать хотя бы одно из полей: title, priority, categoryId, completed.';
  }
  if (!partial) {
    for (const key of ['title', 'priority', 'categoryId']) {
      if (!Object.hasOwn(value, key)) details[key] = 'Поле обязательно.';
    }
  }
  if (Object.hasOwn(value, 'title')) {
    const title = value.title;
    if (typeof title !== 'string') details.title = 'Название должно быть строкой.';
    else {
      const trimmed = title.trim();
      if (trimmed.length < 1) details.title = 'Название обязательно.';
      else if (trimmed.length > 100) details.title = 'Название не длиннее 100 символов.';
    }
  }
  if (Object.hasOwn(value, 'priority') && !PRIORITIES.has(value.priority)) {
    details.priority = 'Приоритет: low, medium или high.';
  }
  if (Object.hasOwn(value, 'categoryId')) {
    const categoryId = value.categoryId;
    if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
      details.categoryId = 'Категория — положительное целое число.';
    } else if (!categoryIds.has(categoryId)) {
      details.categoryId = 'Неизвестная категория.';
    }
  }
  if (partial && Object.hasOwn(value, 'completed') && typeof value.completed !== 'boolean') {
    details.completed = 'Статус должен быть true или false.';
  }
  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }
  const result = {};
  if (Object.hasOwn(value, 'title')) result.title = value.title.trim();
  if (Object.hasOwn(value, 'priority')) result.priority = value.priority;
  if (Object.hasOwn(value, 'categoryId')) result.categoryId = value.categoryId;
  if (partial && Object.hasOwn(value, 'completed')) result.completed = value.completed;
  return result;
}
