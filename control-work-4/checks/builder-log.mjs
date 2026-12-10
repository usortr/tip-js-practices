// КР4, задание 3: программная генерация SQL сборщиком ПР12 с фильтром {completed:false}.
import { buildListTasksQuery } from '../../practice-12/src/query-builders.js';

const query = buildListTasksQuery({ completed: false, priority: null, categoryId: null, q: '' });
console.log('[debug] buildListTasksQuery({ completed: false })');
console.log('[debug] SQL text:');
console.log(query.text);
console.log('[debug] values (плейсхолдеры $1...):', JSON.stringify(query.values));
