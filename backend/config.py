import os
from pathlib import Path

# Локально: backend/../.env (git-ке кірмейді). Vercel-де айнымалылар панельден беріледі.
_env = Path(__file__).resolve().parent.parent / ".env"
if _env.is_file() and not os.getenv("VERCEL"):
    for line in _env.read_text(encoding="utf-8-sig").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip("\"'"))

ON_VERCEL = bool(os.getenv("VERCEL"))
DATABASE_URL = os.getenv("DATABASE_URL", "")
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT") or "5432")
DB_NAME = os.getenv("DB_NAME", "yourpath")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_SSLMODE = os.getenv("DB_SSLMODE", "require" if ON_VERCEL else "prefer")
# Схема тек локалда автоматты қолданылады; production үшін scripts/init_db.py
AUTO_INIT_DB = not ON_VERCEL and os.getenv("AUTO_INIT_DB", "1") == "1"
STORAGE_BACKEND = os.getenv("STORAGE_BACKEND") or ("supabase" if ON_VERCEL else "local")
ALLOWED_ORIGINS = [o.strip() for o in os.getenv(
    "ALLOWED_ORIGINS", "" if ON_VERCEL else "http://127.0.0.1:5500,http://localhost:5500"
).split(",") if o.strip()]
