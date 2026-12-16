# YOURPATH

## Технический отчёт
- **Структура:** в корне статические HTML-страницы, `css/`, `js/`; в `backend/` FastAPI (`main.py`: авторизация, профиль, My Goals, Portfolio; `opportunities.py`: каталог возможностей), PostgreSQL через psycopg2 без ORM. Данные университетов лежат в `js/university-data.js`.
- **Frontend ↔ backend:** относительные запросы `/api/...` на том же домене, адрес backend настраивать не нужно.
- **Авторизация:** email и пароль, PBKDF2-SHA256 (200 000 итераций), случайный Bearer-токен (в базе только хэш), сессия 8 часов, токен хранится в localStorage.
- **Документы:** метаданные в таблице `portfolio_documents`, ключ файла `<user_id>/<uuid>.<ext>`. Локально `backend/storage/`, в production приватный bucket Supabase Storage.
- **Что зависело от компьютера:** база на localhost, файлы на диске, создание базы и схемы при старте, пароль в коде.

## Локальный запуск
1. Скопируйте `.env.example` в `.env` и заполните `DB_PASSWORD`.
2. `pip install -r backend/requirements.txt`
3. `uvicorn app:app --reload` → http://127.0.0.1:8000

## Перед публикацией: обязательная проверка

- В подготовленном для передачи архиве пользовательские файлы из `backend/storage/` не включаются. Исходная копия файлов должна оставаться у владельца до завершения переноса.
- Не добавляйте `.env`, дампы PostgreSQL, реальные ключи Supabase или пользовательские документы в Git. Репозиторий рекомендуется оставить приватным.
- Перед любым запуском `scripts/init_db.py --yes` сделайте резервную копию целевой базы и убедитесь, что `DATABASE_URL` указывает именно на нужную базу. Скрипт выполняет SQL из `backend/schema.sql` и seed каталога; это не read-only операция.
- Перед `pg_restore` используйте отдельную пустую базу Neon. Не выполняйте восстановление поверх базы с нужными данными. Сначала проверьте восстановление на отдельной тестовой базе.
- Локальные проверки не подтверждают реальную совместимость с Vercel, Neon или Supabase. После настройки выполните отдельный smoke-test на Preview deployment.

## Production: Vercel + Neon + Supabase Storage
Supabase используется только для файлов. База данных остаётся в Neon.

1. **Neon** (neon.tech): создайте проект, Connect → скопируйте строку Pooled connection.
2. **Supabase** (supabase.com/dashboard): создайте проект → Storage → New bucket:
   - имя `yourpath-documents`;
   - **Public bucket выключен**;
   - лимит файла 10 МБ;
   - MIME-типы: `application/pdf`, `image/png`, `image/jpeg`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.

   Политики RLS для этого bucket не добавляйте: доступ есть только у сервера.
3. **Ключи:** Project Settings → Data API → Project URL; Project Settings → API Keys → Secret key (`sb_secret_...`). Secret key обходит все политики: храните его только в Vercel и локальном `.env`, не используйте publishable/anon вместо него.
4. **GitHub:** сделайте репозиторий приватным. Перед push проверьте, что в `git status` нет `.env` и `backend/storage`.
5. **Vercel:** Import Project → Root Directory: папка с этим README. Environment Variables:

| Переменная | Значение |
|---|---|
| `DATABASE_URL` | pooled-строка Neon (`sslmode=require`) |
| `STORAGE_BACKEND` | `supabase` |
| `SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
| `SUPABASE_SECRET_KEY` | Secret key |
| `SUPABASE_BUCKET` | `yourpath-documents` |

Если остались переменные `S3_*`, удалите их.

Как работает загрузка: сервер проверяет пользователя и выдаёт подписанный URL на путь `pending/<user_id>/...`, браузер загружает файл напрямую (в обход лимита Vercel 4,5 МБ), затем сервер проверяет размер и переносит файл в `<user_id>/...`. Скачивание идёт только через API с проверкой владельца. Незавершённые загрузки остаются в `pending/`: время от времени очищайте эту папку.

Для Preview-окружений используйте отдельные базу и bucket. Регион Vercel выберите рядом с регионом Neon.

## Перенос данных (только когда решите сами)
Сначала остановите сайт. База в Neon должна быть **пустой**. Не используйте `--clean`.
```
pg_dump -h localhost -U postgres -d yourpath -Fc --no-owner --no-acl -f yourpath.dump
pg_restore -d "<Neon DIRECT connection string>" --no-owner --no-acl --single-transaction yourpath.dump
```
Затем временно впишите в `.env` значения `DATABASE_URL`, `STORAGE_BACKEND=supabase` и `SUPABASE_*` от production:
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
`python tests/e2e.py` (при запущенном сервере и только на тестовой базе и тестовом bucket).
