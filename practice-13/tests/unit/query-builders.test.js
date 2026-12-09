import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildListTasksQuery,
  buildUpdateTaskQuery,
  escapeLikePattern,
} from '../../src/query-builders.js';

const compact = (value) => value.replace(/\s+/g, ' ').trim();
const empty = { completed: null, priority: null, categoryId: null, q: '' };

test('escapeLikePattern не изменяет обычный текст', () => {
  assert.equal(escapeLikePattern('обычный текст'), 'обычный текст');
});

test('SELECT без фильтров не содержит WHERE и имеет порядок', () => {
  const query = buildListTasksQuery(empty);
  assert.deepEqual(query.values, []);
  assert.doesNotMatch(query.text, /\bWHERE\b/i);
  assert.match(compact(query.text), /FROM public\.tasks ORDER BY id$/i);
});

test('SELECT нумерует все параметры в фиксированном порядке', () => {
  const query = buildListTasksQuery({
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'api',
  });
  assert.deepEqual(query.values, [false, 'high', 2, '%api%']);
  assert.match(compact(query.text), /completed = \$1.*priority = \$2.*category_id = \$3/i);
  assert.match(compact(query.text), /title ILIKE \$4 ESCAPE '\\'/i);
});

test('UPDATE использует фиксированный порядок независимо от JSON', () => {
  const query = buildUpdateTaskQuery(34, {
    categoryId: 3,
    priority: 'low',
    title: 'Готово',
  });
  assert.deepEqual(query.values, ['Готово', 'low', 3, 34]);
  assert.match(
    compact(query.text),
    /SET title = \$1, priority = \$2, category_id = \$3 WHERE id = \$4/i,
  );
});

test('escapeLikePattern экранирует %, _ и обратную косую черту', () => {
  assert.equal(escapeLikePattern('50%_готово\\да'), '50\\%\\_готово\\\\да');
  assert.equal(escapeLikePattern('%'), '\\%');
  assert.equal(escapeLikePattern('_'), '\\_');
  assert.equal(escapeLikePattern('\\'), '\\\\');
});

test('SELECT не помещает пользовательский q в SQL-текст', () => {
  const q = "50%_ПРОВЕР\\' OR 1=1 --";
  const query = buildListTasksQuery({ ...empty, q });
  assert.deepEqual(query.values, [`%${escapeLikePattern(q)}%`]);
  assert.doesNotMatch(query.text, /ПРОВЕР|OR 1=1/);
  assert.match(compact(query.text), /title ILIKE \$1 ESCAPE '\\'/i);
});

test('UPDATE одного completed сохраняет значение false', () => {
  const query = buildUpdateTaskQuery(4, { completed: false });
  assert.deepEqual(query.values, [false, 4]);
  assert.match(compact(query.text), /SET completed = \$1 WHERE id = \$2 RETURNING/i);
  assert.match(query.text, /category_id AS "categoryId"/);
});

test('UPDATE отклоняет пустой и неизвестный набор изменений', () => {
  assert.throws(() => buildUpdateTaskQuery(1, {}), /измен|пол/i);
  assert.throws(() => buildUpdateTaskQuery(1, { role: 'admin' }), /неизвест|пол/i);
  assert.throws(() => buildUpdateTaskQuery(1, { title: 'X', id: 9 }), /неизвест|пол/i);
});

test('вариант 3: q со спецсимволами остаётся буквальным параметром и не меняет SQL', () => {
  const q = '50%_\\готово';
  const query = buildListTasksQuery({ ...empty, q });
  assert.deepEqual(query.values, ['%50\\%\\_\\\\готово%']);
  assert.match(compact(query.text), /title ILIKE \$1 ESCAPE '\\'/i);
  assert.doesNotMatch(query.text, /50%|готово/);
  assert.ok(query.values[0].includes('\\%'), '% должен быть экранирован');
  assert.ok(query.values[0].includes('\\_'), '_ должен быть экранирован');
  assert.ok(query.values[0].includes('\\\\'), '\\ должен быть экранирован');
});
