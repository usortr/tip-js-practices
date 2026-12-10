# Контрольная работа № 5

Засимов Фёдор Петрович, ЭФБО-05-25. Дата: 10.12.2026.

Итог для сдачи — `../кр5/КР5_ЭФБО-05-25_ЗасимовФП.docx` (вне репозитория, в папке кр5): четыре задания, код текстом и четыре скриншота фактических запусков. Транскрипты и скриншоты — в `evidence/`, скрипты проверок — в `checks/`.

Контрольная использует готовые решения ПР13–ПР14. Для задания 4 в ПР14 выпущена версия **1.1.0**: `GET /api/health` дополнен метриками `uptimeSec` и `memoryRssMb` (аддитивное совместимое расширение, см. CHANGELOG ПР14); тег v1.0.0 не перемещался.

## Повтор проверки

1. **Задание 1 (транзакции, ПР13):** `node checks/transaction-rollback.mjs` на отдельной базе `tip_tasks_test`: успешный reset (COMMIT) → отзыв права DELETE на categories → reset падает во второй части (SQLSTATE 42501) → ROLLBACK на том же клиенте → 12 задач и 3 категории целы → GRANT → повторный reset успешен. Листинг: транзакционный `reset` из `store.js` ПР13.
2. **Задание 2 (сквозные интеграционные тесты, ПР13):** из practice-13 `npm run test:integration` (10/10) и `npm run test:db` (1/1, реальная PostgreSQL); дополнительно `node --test checks/e2e.test.mjs` — сквозной сценарий: настоящее Express-приложение ПР14 + настоящее хранилище на `tip_tasks_test`, после каждого HTTP-запроса (POST/PATCH/DELETE) фактическая строка проверяется прямым SQL. Листинги: `postgres.test.js` и фрагмент `e2e.test.mjs`.
3. **Задание 3 (Docker, ПР14):** из practice-14 `docker compose up --build -d`, затем `docker ps` — оба контейнера (api и db) healthy. Листинг: полный Dockerfile и compose.yaml. Остановка: `docker compose down` (volume сохраняется).
4. **Задание 4 (healthcheck, логи, CI, ПР14):** `curl http://localhost:5505/api/health` контейнерного экземпляра → `{"data":{"status":"ok","database":"connected","uptimeSec":…,"memoryRssMb":…}}`; `docker compose logs --tail=3 api` — структурированная JSON-запись http_request с requestId. CI: workflow Quality (`.github/workflows/quality.yml`, дублируется в корне репозитория) — release:check на изолированном PostgreSQL service + сборка образа, запуски зелёные. Листинг: health-маршрут 1.1.0, logger.js, quality.yml.

Скриншоты — рендер фактических транскриптов консоли (терминальный стиль); исходные тексты рядом в `evidence/*.txt`.
