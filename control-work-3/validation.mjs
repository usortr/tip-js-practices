import { ApiError } from '../practice-09/src/errors.js';

export function validateDraft(draft, categories) {
  const errors = {};
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Ожидается объект задачи.');
  }
  if (typeof draft.title !== 'string' || !draft.title.trim() || draft.title.trim().length > 100) {
    errors.title = 'Название должно содержать от 1 до 100 символов после trim().';
  }
  if (!['low', 'medium', 'high'].includes(draft.priority)) errors.priority = 'Неизвестный приоритет.';
  if (!Number.isSafeInteger(draft.categoryId) || !categories.some(c => c.id === draft.categoryId)) {
    errors.categoryId = 'Выберите существующую категорию.';
  }
  if (Object.keys(draft).some(key => !['title', 'priority', 'categoryId'].includes(key))) errors.fields = 'Неизвестные поля.';
  if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте поля задачи.', errors);
  return { title: draft.title.trim(), priority: draft.priority, categoryId: draft.categoryId };
}
