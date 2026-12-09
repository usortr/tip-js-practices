-- Вариант 3: задачи высокого приоритета; выполненные сначала, затем по id.
-- Ожидаемый порядок на исходном наборе: 16, 25, 4, 13, 34.
SELECT t.id, t.title, t.completed, t.priority, t.category_id
FROM public.tasks t
WHERE t.priority = 'high'
ORDER BY t.completed DESC, t.id;
