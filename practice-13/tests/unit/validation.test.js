import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const value of [null, [], 'text', 42, true]) {
    assert.throws(
      () => validateTaskInput(value, { categoryIds: categories }),
      (error) =>
        error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR',
      JSON.stringify(value),
    );
  }
});

test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  assert.throws(
    () => validateTaskInput({}, { categoryIds: categories }),
    (error) =>
      error.code === 'VALIDATION_ERROR' &&
      Object.hasOwn(error.details, 'title') &&
      Object.hasOwn(error.details, 'priority') &&
      Object.hasOwn(error.details, 'categoryId'),
  );
  assert.throws(
    () =>
      validateTaskInput(
        { title: 'X', priority: 'low', categoryId: 1, id: 5, completed: false, extra: true },
        { categoryIds: categories },
      ),
    (error) =>
      error.code === 'VALIDATION_ERROR' &&
      Object.hasOwn(error.details, 'id') &&
      Object.hasOwn(error.details, 'completed') &&
      Object.hasOwn(error.details, 'extra') &&
      !Object.hasOwn(error.details, 'title'),
  );
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  assert.throws(
    () => validateTaskInput({}, { partial: true, categoryIds: categories }),
    (error) => error.code === 'VALIDATION_ERROR' && Object.hasOwn(error.details, 'body'),
  );
  for (const value of [{ categoryId: 999 }, { title: 'Новое', categoryId: 999 }]) {
    assert.throws(
      () => validateTaskInput(value, { partial: true, categoryIds: categories }),
      (error) => error.code === 'VALIDATION_ERROR' && Object.hasOwn(error.details, 'categoryId'),
      JSON.stringify(value),
    );
  }
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  const patch = (value) => validateTaskInput(value, { partial: true, categoryIds: categories });
  for (const title of ['', '   ', 42, 'я'.repeat(101)]) {
    assert.throws(
      () => patch({ title }),
      (error) => error.code === 'VALIDATION_ERROR' && Object.hasOwn(error.details, 'title'),
      JSON.stringify(title),
    );
  }
  assert.equal(patch({ title: ` ${'я'.repeat(100)} ` }).title.length, 100);
  for (const priority of ['HIGH', 'urgent', 1]) {
    assert.throws(
      () => patch({ priority }),
      (error) => Object.hasOwn(error.details, 'priority'),
      String(priority),
    );
  }
  for (const completed of ['false', 0, null]) {
    assert.throws(
      () => patch({ completed }),
      (error) => Object.hasOwn(error.details, 'completed'),
      JSON.stringify(completed),
    );
  }
  for (const categoryId of ['2', 0, -1, 2.5, 2147483648]) {
    assert.throws(
      () => patch({ categoryId }),
      (error) => Object.hasOwn(error.details, 'categoryId'),
      JSON.stringify(categoryId),
    );
  }
  assert.deepEqual(patch({ completed: false }), { completed: false });
});
