#!/usr/bin/env bash
# КР4, задание 4: интеграционные тесты уровня данных ПР12 на реальной PostgreSQL.
set -euo pipefail
cd "$(dirname "$0")/../../practice-12"
npm run check:db
