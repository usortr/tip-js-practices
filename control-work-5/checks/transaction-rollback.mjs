// КР5, задание 1: транзакционный reset хранилища ПР13 на отдельной базе tip_tasks_test.
// Ошибка провоцируется во второй части транзакции (DELETE categories после DELETE tasks):
// у роли отзывается право DELETE на categories. Ожидается ROLLBACK и сохранность задач.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createPool } from '../../practice-13/src/db.js';
import { createPostgresStore } from '../../practice-13/src/store.js';

const envPath = fileURLToPath(new URL('../../practice-13/.env', import.meta.url));
const envText = await readFile(envPath, 'utf8');
const connectionString = envText.match(/^DATABASE_URL=(.+)$/m)[1].trim();

const pool = createPool(connectionString);
const store = createPostgresStore(pool);
const counts = async () => {
  const r = await pool.query(
    'SELECT (SELECT count(*) FROM public.tasks) AS tasks, (SELECT count(*) FROM public.categories) AS categories',
  );
  return r.rows[0];
};

try {
  await store.reset();
  console.log('1. Успешный reset (BEGIN ... COMMIT):', JSON.stringify(await counts()));

  await pool.query('REVOKE DELETE ON public.categories FROM tip_app');
  console.log('2. Отозвано право DELETE на categories — ошибка во второй части транзакции.');

  try {
    await store.reset();
    console.log('   ОШИБКА: reset должен был завершиться отказом');
    process.exitCode = 1;
  } catch (error) {
    console.log(`3. reset отказал: SQLSTATE=${error.code} (permission denied).`);
    console.log('   Хранилище выполнило ROLLBACK на том же клиенте и пробросило исходную ошибку.');
  }

  const after = await counts();
  console.log('4. Состояние после отката:', JSON.stringify(after));
  if (after.tasks !== '12' || after.categories !== '3') {
    console.log('   ОШИБКА: первая часть изменений (DELETE tasks) не должна была примениться');
    process.exitCode = 1;
  } else {
    console.log('   Первая часть транзакции (DELETE tasks) отменена: 12 задач и 3 категории целы.');
  }

  await pool.query('GRANT DELETE ON public.categories TO tip_app');
  await store.reset();
  console.log('5. Право возвращено, повторный reset успешен (COMMIT):', JSON.stringify(await counts()));
} finally {
  await pool.query('GRANT DELETE ON public.categories TO tip_app').catch(() => {});
  await pool.end();
}
