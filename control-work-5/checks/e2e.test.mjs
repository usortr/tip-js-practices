// КР5, задание 2: сквозной интеграционный тест HTTP → PostgreSQL.
// Настоящее Express-приложение ПР14 + настоящее хранилище на отдельной базе tip_tasks_test;
// после каждого HTTP-запроса фактическое состояние строк проверяется прямым SQL-запросом.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createApp } from '../../practice-14/src/app.js';
import { createPool } from '../../practice-14/src/db.js';
import { createPostgresStore } from '../../practice-14/src/store.js';
import { startServer, request } from '../../practice-14/tests/support/http.js';

const envText = await readFile(fileURLToPath(new URL('../../practice-13/.env', import.meta.url)), 'utf8');
const connectionString = envText.match(/^DATABASE_URL=(.+)$/m)[1].trim();

test('сквозной сценарий: HTTP-запросы изменяют строки в PostgreSQL', async () => {
  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  await store.reset();
  const running = await startServer(createApp({ store }));
  const sql = (text, values) => pool.query(text, values);
  try {
    const created = await request(running.origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Сквозной тест', priority: 'high', categoryId: 2 }),
    });
    assert.equal(created.response.status, 201);
    const id = created.body.data.id;
    const row1 = (await sql('SELECT title, priority, completed FROM public.tasks WHERE id = $1', [id])).rows[0];
    assert.deepEqual(row1, { title: 'Сквозной тест', priority: 'high', completed: false });

    const updated = await request(running.origin, `/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(updated.response.status, 200);
    const row2 = (await sql('SELECT completed, title FROM public.tasks WHERE id = $1', [id])).rows[0];
    assert.deepEqual(row2, { completed: true, title: 'Сквозной тест' });

    const deleted = await request(running.origin, `/api/tasks/${id}`, { method: 'DELETE' });
    assert.equal(deleted.response.status, 204);
    const row3 = (await sql('SELECT count(*)::int AS n FROM public.tasks WHERE id = $1', [id])).rows[0];
    assert.equal(row3.n, 0);
  } finally {
    try {
      await store.reset();
    } finally {
      await running.close();
      await pool.end();
    }
  }
});
