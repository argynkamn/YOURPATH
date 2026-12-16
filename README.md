# YOURPATH

## Технический отчёт
- **Структура:** в корне статические HTML-страницы, `css/`, `js/`; в `backend/` FastAPI (`main.py`: авторизация, профиль, My Goals, Portfolio; `opportunities.py`: каталог возможностей), PostgreSQL через psycopg2 без ORM. Данные университетов лежат в `js/university-data.js`.
- **Frontend ↔ backend:** относительные запросы `/api/...` на том же домене, адрес backend настраивать не нужно.
- **Авторизация:** email и пароль, PBKDF2-SHA256 (200 000 итераций), случайный Bearer-токен (в базе только хэш), сессия 8 часов, токен хранится в localStorage.
- **Документы:** метаданные в таблице `portfolio_documents`, ключ файла `<user_id>/<uuid>.<ext>`. Локально `backend/storage/`, в production закрытый S3-bucket.
- **Что зависело от компьютера:** база на localhost, файлы на диске, создание базы и схемы при старте, пароль в коде.

## Локальный запуск
1. Скопируйте `.env.example` в `.env` и заполните `DB_PASSWORD`.
2. `pip install -r backend/requirements.txt`
3. `uvicorn app:app --reload` → http://127.0.0.1:8000

## Перед публикацией: обязательная проверка

- В подготовленном для передачи архиве пользовательские файлы из `backend/storage/` не включаются. Исходная копия файлов должна оставаться у владельца до завершения переноса.
- Не добавляйте `.env`, дампы PostgreSQL, реальные ключи R2 или пользовательские документы в Git. Репозиторий рекомендуется оставить приватным.
- Перед любым запуском `scripts/init_db.py --yes` сделайте резервную копию целевой базы и убедитесь, что `DATABASE_URL` указывает именно на нужную базу. Скрипт выполняет SQL из `backend/schema.sql` и seed каталога; это не read-only операция.
- Перед `pg_restore` используйте отдельную пустую базу Neon. Не выполняйте восстановление поверх базы с нужными данными. Сначала проверьте восстановление на отдельной тестовой базе.
- Локальные проверки не подтверждают реальную совместимость с Vercel, Neon или Cloudflare R2. После настройки выполните отдельный smoke-test на Preview deployment.

## Production: Vercel + Neon + Cloudflare R2
Подойдёт и другое S3-совместимое хранилище.

1. **Neon** (neon.tech): создайте проект, Connect → скопируйте строку Pooled connection.
2. **R2** (dash.cloudflare.com → R2): создайте закрытый (не public) bucket; Manage API Tokens → права Object Read & Write только на него.
3. Bucket → Settings → CORS (подставьте свой домен):
   ```json
   [{"AllowedOrigins":["https://YOUR-APP.vercel.app"],"AllowedMethods":["PUT"],"AllowedHeaders":["content-type"]}]
   ```
   Object lifecycle rules: удалять объекты с префиксом `pending/` через 1 день.
4. **GitHub:** сделайте репозиторий приватным. Перед push проверьте, что в `git status` нет `.env` и `backend/storage`.
5. **Vercel:** Import Project → Root Directory: папка с этим README. Environment Variables:

| Переменная | Значение |
|---|---|
| `DATABASE_URL` | pooled-строка Neon (`sslmode=require`) |
| `STORAGE_BACKEND` | `s3` |
| `S3_ENDPOINT_URL` | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `S3_REGION` | `auto` |
| `S3_BUCKET` | имя bucket |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | из токена R2 |

Для Preview-окружений используйте отдельные базу и bucket. Регион Vercel выберите рядом с регионом Neon.

## Перенос данных (только когда решите сами)
Сначала остановите сайт. База в Neon должна быть **пустой**. Не используйте `--clean`.
```
pg_dump -h localhost -U postgres -d yourpath -Fc --no-owner --no-acl -f yourpath.dump
pg_restore -d "<Neon DIRECT connection string>" --no-owner --no-acl --single-transaction yourpath.dump
```
Затем временно впишите в `.env` значения `DATABASE_URL` и `S3_*` от production:
```
python scripts/init_db.py          # только покажет, какая это база
python scripts/init_db.py --yes    # дополнит схему
python scripts/upload_storage.py   # пробный прогон
python scripts/upload_storage.py --apply
```
Если переносить нечего, `pg_dump` и `pg_restore` не нужны, но `init_db.py --yes` обязателен.
`init_db.py` обновляет 12 программ каталога значениями из кода.
После переноса сравните число строк и откройте несколько документов. Старую базу и копию `storage` сохраните.

## Безопасность
- **Смените пароль PostgreSQL**, который раньше был записан в `config.py`.
- После 10 неудачных входов за 15 минут email временно блокируется.
- Пока нет: подтверждения почты, восстановления пароля, ограничения по IP (можно включить в Vercel Firewall).

## Тесты
`python tests/e2e.py` (при запущенном сервере и только на тестовой базе).
