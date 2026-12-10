# Сценарий итоговой демонстрации

## Паспорт

- Коммит: «Add pr14» (f75ab01); итоговый проверенный коммит несёт тег `v1.0.0` (`git show v1.0.0`)
- Тег: `v1.0.0`
- Версия: `1.0.0` (package.json, RELEASE_VERSION, CHANGELOG и тег совпадают)
- Время полного запуска: образ собирается заранее; `docker compose up -d` с готовым образом — около 16 с до healthy обоих сервисов (фактический прогон 09.12.2026)

## План показа

| Время | Действие                                                          | Проверяемое свойство               | Ожидаемый результат                                                                                           |
| ----: | ----------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
|  0:00 | `git log -1 --oneline`, `git tag`, `git status`                   | версия, commit, tag, чистое дерево | коммит «Add pr14», тег v1.0.0, дерево чистое; схема React → API → store → Pool → PostgreSQL                   |
|  1:00 | `docker compose up -d`, `docker compose ps`, `curl /health/ready` | воспроизводимый запуск             | контейнеры api/db запущены, db healthy; readiness 200 `{"status":"ready","version":"1.0.0"}`                  |
|  2:00 | создать задачу через API/клиент, прочитать список, PATCH, фильтр  | основной пользовательский сценарий | POST 201 + Location; GET содержит запись; PATCH меняет только переданное поле; фильтр возвращает ожидаемые id |
|  4:00 | POST с categoryId 999 и сломанным JSON                            | валидация и безопасная ошибка      | 400 VALIDATION_ERROR с details; 400 INVALID_JSON; данные не изменены, внутренних деталей БД нет               |
|  5:00 | `docker compose restart api`, повторный GET созданной записи      | постоянство                        | id и значения сохранились после перезапуска (named volume)                                                    |
|  6:00 | `curl -i /api/tasks`, `docker compose logs --tail=5 api`          | наблюдаемость                      | заголовок X-Request-Id; JSON-запись http_request с method/path/status/durationMs и тем же requestId           |
|  7:00 | `npm run quality`, ссылка на зелёный CI                           | локальный gate и CI                | exit 0, 56 pass; workflow Quality зелёный (release:check + docker build)                                      |
|  8:00 | тест варианта 3 и демонстрация 503 при зависшем ping              | вариант и ограничение              | readiness ограничен по времени; оставшийся риск — отсутствие авторизации и CORS `*` (локальная среда)         |

Во время показа не выполняются команды, способные удалить volume (`down -v`), изменить историю Git или раскрыть `.env`. Длинная сборка образа выполняется заранее.

## Запасной сценарий

Если сеть недоступна или сборка долгая:

1. Показать заранее сохранённые доказательства: ссылку на зелёный запуск GitHub Actions (workflow Quality, https://github.com/usortr/tip-js-practices/actions/runs/48494255940), короткий вывод `npm test` (56 pass, 0 fail/todo/skip) и `npm run quality` (exit 0).
2. Запустить уже собранный образ без пересборки: `docker compose up -d` (без `--build`); при недоступности Docker — локальный `npm start` с PostgreSQL и `npm run smoke`.
3. Повторить команды из README: `curl /health/live`, `curl /health/ready`, POST/GET/PATCH/DELETE, `docker compose logs --tail=50 api`.
4. Постоянство показать локальным перезапуском API (SIGINT → `npm start`) и повторным GET созданной записи.
