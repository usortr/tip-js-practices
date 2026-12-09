export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];
  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority !== null && filters.priority !== undefined) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }
  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT ${taskColumns} FROM public.tasks${where} ORDER BY id`,
    values,
  };
}

const UPDATE_FIELDS = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function buildUpdateTaskQuery(id, changes) {
  for (const key of Object.keys(changes)) {
    if (!UPDATE_FIELDS.some(([json]) => json === key)) {
      throw new Error(`Неизвестное поле изменения: ${key}.`);
    }
  }
  const sets = [];
  const values = [];
  for (const [json, column] of UPDATE_FIELDS) {
    if (Object.hasOwn(changes, json)) {
      values.push(changes[json]);
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) throw new Error('Нет изменений для обновления.');
  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING ${taskColumns}`,
    values,
  };
}
