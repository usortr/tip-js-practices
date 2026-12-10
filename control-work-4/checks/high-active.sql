-- КР4, задание 2: все невыполненные задачи высокого приоритета.
-- В схеме ПР11 нет колонки created_at: порядок создания отражает монотонно
-- возрастающий разреженный id (identity), поэтому сортировка по дате создания
-- эквивалентна ORDER BY id.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE NOT completed AND priority = 'high'
ORDER BY id;
