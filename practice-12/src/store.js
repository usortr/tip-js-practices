import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';
import { seedCategories, seedTasks } from './seed-data.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

function rowsPlaceholders(rows, columns) {
  return rows
    .map((_, row) => `(${Array.from({ length: columns }, (_, col) => `$${row * columns + col + 1}`).join(', ')})`)
    .join(', ');
}

export function createPostgresStore(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

  return {
    async ping() {
      const result = await pool.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    async listCategories() {
      const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
      return result.rows;
    },

    async listTasks(filters = noFilters) {
      const query = buildListTasksQuery(filters);
      const result = await pool.query(query);
      return result.rows;
    },

    async getTask(id) {
      const result = await pool.query(
        `SELECT ${taskColumns} FROM public.tasks WHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async createTask(value) {
      const result = await pool.query(
        `INSERT INTO public.tasks (title, priority, category_id)
         VALUES ($1, $2, $3)
         RETURNING ${taskColumns}`,
        [value.title, value.priority, value.categoryId],
      );
      return result.rows[0];
    },

    async updateTask(id, changes) {
      const query = buildUpdateTaskQuery(id, changes);
      const result = await pool.query(query);
      return result.rows[0] ?? null;
    },

    async deleteTask(id) {
      const result = await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);
      return result.rowCount === 1;
    },

    async reset() {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM public.tasks');
        await client.query('DELETE FROM public.categories');
        await client.query(
          `INSERT INTO public.categories (id, name) VALUES ${rowsPlaceholders(seedCategories, 2)}`,
          seedCategories.flatMap(category => [category.id, category.name]),
        );
        await client.query(
          `INSERT INTO public.tasks (id, title, completed, priority, category_id) VALUES ${rowsPlaceholders(seedTasks, 5)}`,
          seedTasks.flatMap(task => [task.id, task.title, task.completed, task.priority, task.categoryId]),
        );
        await client.query(
          `SELECT setval(pg_get_serial_sequence('public.categories', 'id'), (SELECT max(id) FROM public.categories), true)`,
        );
        await client.query(
          `SELECT setval(pg_get_serial_sequence('public.tasks', 'id'), (SELECT max(id) FROM public.tasks), true)`,
        );
        await client.query('COMMIT');
        return { reset: true, total: seedTasks.length };
      } catch (error) {
        // Соединение могло быть потеряно: откат не должен затмить исходную ошибку.
        try { await client.query('ROLLBACK'); } catch {}
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
