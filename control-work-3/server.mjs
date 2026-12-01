import express from '../practice-09/node_modules/express/index.js';
import { createRouter } from '../practice-09/src/routes.js';
import { createStore } from '../practice-09/src/store.js';
import { ApiError, errorHandler } from '../practice-09/src/errors.js';
import { validateDraft } from './validation.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { selectTasks } from '../practice-09/src/task-service.js';

// Расширение ПР9 для КР3: POST подключён перед read-only роутером ПР9.
export function createControlApp() {
  const app = express();
  app.get('/control', (req, res) => res.sendFile(fileURLToPath(new URL('./request-client.html', import.meta.url))));
  const store = createStore();
  const created = [];
  let nextId = 35;
  app.use(express.json({ limit: '16kb' }));
  app.post('/api/tasks', (req, res) => {
    const value = validateDraft(req.body, store.listCategories());
    const data = { id: nextId++, ...value, completed: false };
    created.push(data);
    res.status(201).location(`/api/tasks/${data.id}`).json({ data });
  });
  app.use('/api', createRouter({
    ...store,
    listTasks: filters => [...store.listTasks(filters), ...selectTasks(created, filters)],
    getTask: id => store.getTask(id) ?? created.find(task => task.id === id) ?? null,
  }));
  app.use((req, res, next) => next(new ApiError(404, 'ROUTE_NOT_FOUND', 'Маршрут не найден.')));
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') return next(new ApiError(400, 'INVALID_JSON', 'Некорректный JSON.'));
    if (error.type === 'entity.too.large') return next(new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Слишком большое тело.'));
    next(error);
  });
  app.use(errorHandler);
  return app;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createControlApp().listen(5505, '127.0.0.1', () => console.log('КР3: http://127.0.0.1:5505/api'));
}
