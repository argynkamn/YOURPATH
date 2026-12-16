import hashlib
import hmac
import locale
import re
import secrets
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional
import psycopg2
import psycopg2.extras
import os
import uuid
import logging
import time
from urllib.parse import quote, urlparse
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from psycopg2 import sql
from pydantic import BaseModel, Field
import config
import filestore
import opportunities
from config import DATABASE_URL, DB_HOST, DB_NAME, DB_PASSWORD, DB_PORT, DB_SSLMODE, DB_USER
BASE = Path(__file__).resolve().parent
ROOT = BASE.parent 
MAX_FILE = 10 * 1024 * 1024
DOC_CATEGORIES = {"passport", "diploma", "language", "motivation", "recommendation", "cv", "sat", "portfolio_work", "other"}
FILE_TYPES = {
    ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
SESSION_HOURS = 8
ITERATIONS = 200_000
LOGIN_RE = re.compile(r"^[a-z0-9_.-]{3,30}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
def describe_db_error(exc: UnicodeDecodeError) -> str:
    raw = exc.object if isinstance(exc.object, (bytes, bytearray)) else b""
    for enc in (locale.getpreferredencoding(False), "cp1251", "cp866"):
        try:
            text = bytes(raw).decode(enc)
            break
        except (UnicodeDecodeError, LookupError, TypeError):
            continue
    else:
        text = bytes(raw).decode("utf-8", errors="replace")
    return (
        "PostgreSQL-ге қосылу мүмкін болмады.\n"
        "Сервердің жауабы: " + text.strip() + "\n"
        "Тексеріңіз: 1) PostgreSQL қосулы ма; 2) backend/config.py ішіндегі DB_USER және "
        "DB_PASSWORD дұрыс па (пайдаланушы мен құпиясөз pgAdmin-дегі сияқты болуы керек)."
    )
logger = logging.getLogger("yourpath.performance")


class TimedRealDictCursor(psycopg2.extras.RealDictCursor):
    """Логирует длительность SQL без записи текста запросов и параметров."""

    def execute(self, query, vars=None):
        started = time.perf_counter()
        try:
            return super().execute(query, vars)
        finally:
            logger.info(
                "db_sql_execute_ms=%.1f",
                (time.perf_counter() - started) * 1000,
            )

    def fetchall(self):
        started = time.perf_counter()
        try:
            return super().fetchall()
        finally:
            logger.info(
                "db_fetchall_ms=%.1f",
                (time.perf_counter() - started) * 1000,
            )

    def fetchone(self):
        started = time.perf_counter()
        try:
            return super().fetchone()
        finally:
            logger.info(
                "db_fetchone_ms=%.1f",
                (time.perf_counter() - started) * 1000,
            )


def connect(dbname: Optional[str] = None):
    try:
        if DATABASE_URL and dbname is None:
            return psycopg2.connect(DATABASE_URL, connect_timeout=10, client_encoding="utf8")
        return psycopg2.connect(
            host=DB_HOST, port=DB_PORT, dbname=dbname or DB_NAME,
            user=DB_USER, password=DB_PASSWORD, connect_timeout=10, sslmode=DB_SSLMODE, client_encoding="utf8",
        )
    except UnicodeDecodeError as exc:
        raise RuntimeError(describe_db_error(exc)) from None
@contextmanager
def db():
    """Бір транзакция: сәтті болса commit, қате болса rollback."""
    connect_started = time.perf_counter()
    conn = connect()
    logger.info(
        "db_connect_ms=%.1f",
        (time.perf_counter() - connect_started) * 1000,
    )
    db_started = time.perf_counter()
    try:
        with conn:
            with conn.cursor(cursor_factory=TimedRealDictCursor) as cur:
                yield cur
    finally:
        conn.close()
        logger.info(
            "db_connection_lifecycle_ms=%.1f",
            (time.perf_counter() - db_started) * 1000,
        )
def ensure_database():
    conn = connect("postgres")
    try:
        conn.autocommit = True
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (DB_NAME,))
            if cur.fetchone() is None:
                cur.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(DB_NAME)))
    finally:
        conn.close()
def init_db():
    with db() as cur:
        cur.execute((BASE / "schema.sql").read_text(encoding="utf-8"))
@asynccontextmanager
async def lifespan(_app):
    if config.AUTO_INIT_DB:
        if not DATABASE_URL:
            ensure_database()
        init_db()
        opportunities.seed(db)
    yield
app = FastAPI(title="YOURPATH", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.middleware("http")
async def security_headers(request, call_next):
    request_started = time.perf_counter()
    response = await call_next(request)
    if request.url.path == "/api/opportunities/saved":
        logger.info(
            "request_path=%s request_total_ms=%.1f status=%s",
            request.url.path,
            (time.perf_counter() - request_started) * 1000,
            response.status_code,
        )
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "same-origin")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


def hash_password(password: str, salt: Optional[bytes] = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    return salt.hex() + "$" + digest.hex()
def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, hash_hex = stored.split("$")
        candidate = hash_password(password, bytes.fromhex(salt_hex)).split("$")[1]
    except ValueError:
        return False
    return hmac.compare_digest(candidate, hash_hex)
def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
class RegisterIn(BaseModel):
    full_name: str = ""
    email: str = ""
    password: str = ""
    password2: str = ""
class LoginIn(BaseModel):
    email: str = ""
    password: str = ""
class ProfileIn(BaseModel):
    full_name: str = Field("", max_length=120)
    status: str = Field("", max_length=20)
    grade: str = Field("", max_length=20)
    country: str = Field("", max_length=100)
    school: str = Field("", max_length=120)
    gpa: str = Field("", max_length=10)
    english: str = Field("", max_length=10)
    ielts: str = Field("", max_length=10)
    toefl: str = Field("", max_length=10)
    sat: str = Field("", max_length=10)
    achievements: str = Field("", max_length=500)
    specialty: str = Field("", max_length=80)
    countries: list[str] = Field([], max_length=30)
    level: str = Field("", max_length=30)
    year: str = Field("", max_length=4)
    budget: str = Field("", max_length=20)
    funding: str = Field("", max_length=20)
class GoalIn(BaseModel):
    note: str = ""

def fail(status: int, message: str = "", errors: Optional[dict] = None):
    detail = {"message": message}
    if errors:
        detail["errors"] = errors
    raise HTTPException(status_code=status, detail=detail)
@app.post("/api/register", status_code=201)
def register(data: RegisterIn):
    full_name = data.full_name.strip()
    email = data.email.strip().lower()
    errors = {}
    if not full_name:
        errors["full_name"] = "Аты-жөніңізді енгізіңіз"
    if not email:
        errors["email"] = "Электрондық поштаны енгізіңіз"
    elif len(email) > 120 or not EMAIL_RE.match(email):
        errors["email"] = "Электрондық пошта дұрыс емес"
    if not data.password:
        errors["password"] = "Құпиясөзді енгізіңіз"
    elif len(data.password) < 8:
        errors["password"] = "Құпиясөз кемінде 8 таңба болуы керек"
    elif not (re.search(r"[A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]", data.password) and re.search(r"\d", data.password)):
        errors["password"] = "Құпиясөзде әріп пен сан болуы керек"
    if not data.password2:
        errors["password2"] = "Құпиясөзді қайталаңыз"
    elif data.password != data.password2:
        errors["password2"] = "Құпиясөздер сәйкес келмейді"
    if errors:
        fail(400, "Өрістерді дұрыс толтырыңыз", errors)
    try:
        with db() as cur:
            cur.execute("SELECT 1 FROM users WHERE lower(email) = %s", (email,))
            if cur.fetchone():
                fail(409, "Бұл пошта бұрыннан тіркелген", {"email": "Бұл пошта бұрыннан тіркелген"})
            cur.execute(
                "INSERT INTO users (full_name, email, password_hash) VALUES (%s, %s, %s)",
                (full_name, email, hash_password(data.password)),
            )
    except psycopg2.errors.UniqueViolation:
        fail(409, "Бұл пошта бұрыннан тіркелген", {"email": "Бұл пошта бұрыннан тіркелген"})
    return {"message": "Тіркелу сәтті өтті"}
def record_failure(key: str):
    with db() as cur:
        cur.execute("INSERT INTO login_attempts (email_hash) VALUES (%s)", (key,))


@app.post("/api/login")
def login(data: LoginIn):
    email = data.email.strip().lower()
    errors = {}
    if not email:
        errors["email"] = "Электрондық поштаны енгізіңіз"
    elif not EMAIL_RE.match(email):
        errors["email"] = "Электрондық пошта дұрыс емес"
    if not data.password:
        errors["password"] = "Құпиясөзді енгізіңіз"
    if errors:
        fail(400, "Барлық өрісті толтырыңыз", errors)

    key = token_hash(email)
    with db() as cur:
        cur.execute("DELETE FROM login_attempts WHERE attempted_at < now() - interval '15 minutes'")
        cur.execute("SELECT count(*) AS n FROM login_attempts WHERE email_hash = %s", (key,))
        if cur.fetchone()["n"] >= 10:
            fail(429, "Тым көп сәтсіз әрекет. 15 минуттан кейін қайталаңыз.")
    with db() as cur:
        cur.execute("SELECT id, full_name, password_hash, last_login_at FROM users WHERE lower(email) = %s", (email,))
        user = cur.fetchone()
        if user is None:
            record_failure(key)
            hash_password(data.password)  # уақыт айырмашылығы поштаның бар-жоғын көрсетпеуі үшін
            fail(401, "Электрондық пошта немесе құпиясөз қате")
        if not verify_password(data.password, user["password_hash"]):
            record_failure(key)
            fail(401, "Электрондық пошта немесе құпиясөз қате")
        token = secrets.token_urlsafe(32)
        expires = datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS)
        cur.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (%s, %s, %s)",
            (token_hash(token), user["id"], expires),
        )
        first_login = user["last_login_at"] is None
        cur.execute("UPDATE users SET last_login_at = now() WHERE id = %s", (user["id"],))
    return {"token": token, "full_name": user["full_name"], "first_login": first_login}
def current_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        fail(401, "Жүйеге кіру қажет")
    th = token_hash(authorization[7:])
    with db() as cur:
        cur.execute(
            "SELECT u.id, u.full_name, u.login, u.email FROM sessions s JOIN users u ON u.id = s.user_id "
            "WHERE s.token_hash = %s AND s.expires_at > now()",
            (th,),
        )
        user = cur.fetchone()
    if user is None:
        fail(401, "Сессия аяқталды, қайта кіріңіз")
    return user
@app.get("/api/me")
def me(user=Depends(current_user)):
    return {"id": user["id"], "full_name": user["full_name"], "email": user["email"], "login": user["login"] or user["email"]}
@app.get("/api/profile")
def get_profile(user=Depends(current_user)):
    with db() as cur:
        cur.execute(
            """
            SELECT *
            FROM user_profiles
            WHERE user_id = %s
            """,
            (user["id"],)
        )
        profile = cur.fetchone()

    if profile is None:
        return {"profile": None}

    return {"profile": dict(profile)}


@app.put("/api/profile")
def save_profile(data: ProfileIn, user=Depends(current_user)):

    with db() as cur:
        cur.execute(
            """
            INSERT INTO user_profiles (
                user_id, full_name, status, grade, country,
                school, gpa, english, ielts, toefl, sat,
                achievements, specialty, countries,
                level, year, budget, funding
            )
            VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, %s, %s
            )
            ON CONFLICT (user_id)
            DO UPDATE SET
                full_name = EXCLUDED.full_name,
                status = EXCLUDED.status,
                grade = EXCLUDED.grade,
                country = EXCLUDED.country,
                school = EXCLUDED.school,
                gpa = EXCLUDED.gpa,
                english = EXCLUDED.english,
                ielts = EXCLUDED.ielts,
                toefl = EXCLUDED.toefl,
                sat = EXCLUDED.sat,
                achievements = EXCLUDED.achievements,
                specialty = EXCLUDED.specialty,
                countries = EXCLUDED.countries,
                level = EXCLUDED.level,
                year = EXCLUDED.year,
                budget = EXCLUDED.budget,
                funding = EXCLUDED.funding,
                updated_at = NOW()
            """,
            (
                user["id"], data.full_name, data.status,
                data.grade, data.country, data.school,
                data.gpa, data.english, data.ielts,
                data.toefl, data.sat, data.achievements,
                data.specialty, data.countries, data.level,
                data.year, data.budget, data.funding
            )
        )

        cur.execute(
            "UPDATE users SET full_name = %s WHERE id = %s",
            (data.full_name, user["id"])
        )

    return {"message": "Профиль сәтті сақталды"}
@app.get("/api/goals")
def get_goals(user=Depends(current_user)):
    with db() as cur:
        cur.execute(
            "SELECT university_id, note FROM user_goals WHERE user_id = %s ORDER BY updated_at DESC",
            (user["id"],)
        )
        rows = cur.fetchall()
    return {"goals": [{"university_id": row["university_id"], "note": row["note"] or ""} for row in rows]}


@app.put("/api/goals/{university_id}")
def save_goal(university_id: int, data: GoalIn, user=Depends(current_user)):
    if university_id < 1 or university_id > 100000:
        fail(400, "Университет нөмірі дұрыс емес")
    note = data.note.strip()
    if len(note) > 300:
        fail(400, "Деректерді дұрыс толтырыңыз", {"note": "Ескертпе ең көбі 300 таңба болуы керек"})
    with db() as cur:
        cur.execute(
            """
            INSERT INTO user_goals (user_id, university_id, note)
            VALUES (%s, %s, %s)
            ON CONFLICT (user_id, university_id)
            DO UPDATE SET note = EXCLUDED.note, updated_at = NOW()
            RETURNING university_id, note
            """,
            (user["id"], university_id, note)
        )
        row = cur.fetchone()
    return {"goal": {"university_id": row["university_id"], "note": row["note"] or ""}}


@app.delete("/api/goals/{university_id}")
def delete_goal(university_id: int, user=Depends(current_user)):
    with db() as cur:
        cur.execute(
            "DELETE FROM user_goals WHERE user_id = %s AND university_id = %s",
            (user["id"], university_id)
        )
    return {"message": "Университет My Goals тізімінен алынды"}


# Portfolio: құжаттар тек иесіне көрінеді (user_id бойынша). Файлдың ішкі жолы (file_path) ешқашан қайтарылмайды.
DOC_COLUMNS = "id, category, title, storage, url, is_extra, file_name, file_size, created_at, updated_at"


def doc_out(row):
    return {
        "id": row["id"],
        "category": row["category"],
        "title": row["title"],
        "storage": row["storage"],
        "url": row["url"] if row["storage"] == "link" else None,
        "is_extra": row["is_extra"],
        "file_name": row["file_name"] if row["storage"] == "file" else None,
        "file_size": row["file_size"] if row["storage"] == "file" else None,
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def remove_file(path):
    if path:
        filestore.delete(path)


def check_name(filename: str):
    name = os.path.basename(filename or "")
    ext = os.path.splitext(name)[1].lower()
    if ext not in FILE_TYPES:
        fail(400, "Файл түрі қолдау таппайды", {"file": "Тек PDF, JPG, PNG, DOC, DOCX файлдары рұқсат етілген"})
    return name, ext


def check_size(size: int):
    if size <= 0:
        fail(400, "Файл бос", {"file": "Файл бос"})
    if size > MAX_FILE:
        fail(400, "Файл тым үлкен", {"file": "Файл көлемі 10 МБ-тан аспауы керек"})


async def read_upload(user_id: int, file: UploadFile):
    """Локал режим: файл сервер арқылы келеді."""
    name, ext = check_name(file.filename)
    data = await file.read(MAX_FILE + 1)
    check_size(len(data))
    rel = f"{user_id}/{uuid.uuid4().hex}{ext}"
    filestore.save(rel, data, FILE_TYPES[ext])
    return rel, name[:200], len(data), FILE_TYPES[ext]


def take_upload(user_id: int, upload_key: str, file_name: str):
    """Bucket-ке тікелей жүктелген файлды тексеріп, тұрақты кілтке көшіреді."""
    name, ext = check_name(file_name)
    if not re.fullmatch(rf"pending/{user_id}/[0-9a-f]{{32}}{re.escape(ext)}", upload_key):
        fail(400, "Файлды таңдаңыз", {"file": "Файлды қайта таңдаңыз"})
    size = filestore.size_of(upload_key)
    if size is None:
        fail(400, "Файл жүктелмеді", {"file": "Файл жүктелмеді, қайталаңыз"})
    check_size(size)
    rel = f"{user_id}/{uuid.uuid4().hex}{ext}"
    filestore.move(upload_key, rel)
    return rel, name[:200], size, FILE_TYPES[ext]


async def receive_file(user_id, file, upload_key, file_name):
    if upload_key and filestore.is_remote():
        return take_upload(user_id, upload_key, file_name)
    if file is None or not file.filename:
        fail(400, "Файлды таңдаңыз", {"file": "Файлды таңдаңыз"})
    return await read_upload(user_id, file)


class UploadIn(BaseModel):
    file_name: str
    size: int


@app.post("/api/portfolio/uploads")
def start_upload(data: UploadIn, user=Depends(current_user)):
    _, ext = check_name(data.file_name)
    check_size(data.size)
    if not filestore.is_remote():
        return {"mode": "server"}
    key = f"pending/{user['id']}/{uuid.uuid4().hex}{ext}"
    return {"mode": "direct", "key": key, "content_type": FILE_TYPES[ext],
            "url": filestore.upload_url(key)}


def clean_document_input(category: str, title: str, storage: str, url: str):
    category = category.strip()
    title = title.strip()
    storage = storage.strip()
    url = url.strip()
    errors = {}
    if category not in DOC_CATEGORIES:
        errors["category"] = "Құжат санатын таңдаңыз"
    if len(title) > 120:
        errors["title"] = "Атау ең көбі 120 таңба болуы керек"
    if storage not in ("file", "link"):
        errors["storage"] = "Жүктеу тәсілін таңдаңыз"
    if storage == "link":
        parsed = urlparse(url)
        if not url:
            errors["url"] = "Сілтемені енгізіңіз"
        elif len(url) > 1000 or parsed.scheme not in ("http", "https") or not parsed.netloc:
            errors["url"] = "Сілтеме http:// немесе https:// деп басталуы керек"
    if errors:
        fail(400, "Өрістерді дұрыс толтырыңыз", errors)
    return category, title, storage, url


@app.get("/api/portfolio/documents")
def list_portfolio_documents(user=Depends(current_user)):
    with db() as cur:
        cur.execute(
            f"SELECT {DOC_COLUMNS} FROM portfolio_documents WHERE user_id = %s ORDER BY created_at",
            (user["id"],)
        )
        rows = cur.fetchall()
    return {"documents": [doc_out(r) for r in rows]}


@app.post("/api/portfolio/documents", status_code=201)
async def add_portfolio_document(
    category: str = Form(""), title: str = Form(""), storage: str = Form(""), url: str = Form(""),
    upload_key: str = Form(""), file_name: str = Form(""),
    file: Optional[UploadFile] = File(default=None), user=Depends(current_user),
):
    category, title, storage, url = clean_document_input(category, title, storage, url)
    if category != "other":
        with db() as cur:
            cur.execute("SELECT 1 FROM portfolio_documents WHERE user_id = %s AND category = %s", (user["id"], category))
            if cur.fetchone():
                fail(409, "Бұл санатта құжат бар. Оны ауыстырыңыз.", {"category": "Бұл санатта құжат бар. Оны ауыстырыңыз."})
    rel = fname = size = mime = None
    if storage == "file":
        rel, fname, size, mime = await receive_file(user["id"], file, upload_key, file_name)
    final_title = title or fname or "Құжат"
    try:
        with db() as cur:
            cur.execute(
                f"""INSERT INTO portfolio_documents (user_id, category, title, storage, url, file_path, is_extra, file_name, file_size, mime)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING {DOC_COLUMNS}""",
                (user["id"], category, final_title[:120], storage, url if storage == "link" else None, rel,
                 category == "other", fname, size, mime),
            )
            row = cur.fetchone()
    except Exception:
        remove_file(rel)
        raise
    return {"document": doc_out(row)}


@app.put("/api/portfolio/documents/{doc_id}")
async def replace_portfolio_document(
    doc_id: int, title: str = Form(""), storage: str = Form(""), url: str = Form(""),
    upload_key: str = Form(""), file_name: str = Form(""),
    file: Optional[UploadFile] = File(default=None), user=Depends(current_user),
):
    with db() as cur:
        cur.execute("SELECT category, file_path FROM portfolio_documents WHERE id = %s AND user_id = %s", (doc_id, user["id"]))
        old = cur.fetchone()
    if old is None:
        fail(404, "Құжат табылмады")
    category, title, storage, url = clean_document_input(old["category"], title, storage, url)
    rel = fname = size = mime = None
    if storage == "file":
        rel, fname, size, mime = await receive_file(user["id"], file, upload_key, file_name)
    final_title = title or fname or "Құжат"
    try:
        with db() as cur:
            cur.execute(
                f"""UPDATE portfolio_documents
                    SET title = %s, storage = %s, url = %s, file_path = %s, file_name = %s, file_size = %s, mime = %s, updated_at = NOW()
                    WHERE id = %s AND user_id = %s RETURNING {DOC_COLUMNS}""",
                (final_title[:120], storage, url if storage == "link" else None, rel, fname, size, mime, doc_id, user["id"]),
            )
            row = cur.fetchone()
    except Exception:
        remove_file(rel)
        raise
    remove_file(old["file_path"])
    return {"document": doc_out(row)}


@app.delete("/api/portfolio/documents/{doc_id}")
def delete_portfolio_document(doc_id: int, user=Depends(current_user)):
    with db() as cur:
        cur.execute("DELETE FROM portfolio_documents WHERE id = %s AND user_id = %s RETURNING file_path", (doc_id, user["id"]))
        row = cur.fetchone()
    if row is None:
        fail(404, "Құжат табылмады")
    remove_file(row["file_path"])
    return {"message": "Құжат Portfolio-дан жойылды"}


@app.get("/api/portfolio/documents/{doc_id}/file")
def get_portfolio_file(doc_id: int, user=Depends(current_user)):
    with db() as cur:
        cur.execute(
            "SELECT file_path, file_name, mime FROM portfolio_documents WHERE id = %s AND user_id = %s AND storage = 'file'",
            (doc_id, user["id"]),
        )
        row = cur.fetchone()
    if row is None or not row["file_path"]:
        fail(404, "Файл табылмады")
    chunks = filestore.stream(row["file_path"])
    if chunks is None:
        fail(404, "Файл табылмады")
    # Ағынмен беру: Vercel-дің 4.5 МБ жауап шегіне тірелмейді
    return StreamingResponse(chunks, media_type=row["mime"] or "application/octet-stream", headers={
        "Content-Disposition": "inline; filename*=UTF-8''" + quote(row["file_name"] or "document"),
        "X-Content-Type-Options": "nosniff",
    })


@app.post("/api/logout")
def logout(authorization: Optional[str] = Header(default=None)):
    if authorization and authorization.startswith("Bearer "):
        with db() as cur:
            cur.execute("DELETE FROM sessions WHERE token_hash = %s", (token_hash(authorization[7:]),))
    return {"message": "Шықтыңыз"}
def page(name: str) -> FileResponse:
    return FileResponse(ROOT / name)
@app.get("/", include_in_schema=False)
@app.get("/index.html", include_in_schema=False)
def index_page():
    return page("index.html")
@app.get("/login.html", include_in_schema=False)
def login_page():
    return page("login.html")
@app.get("/register.html", include_in_schema=False)
def register_page():
    return page("register.html")


@app.get("/profile.html", include_in_schema=False)
def profile_page():
    return page("profile.html")


@app.get("/universities.html", include_in_schema=False)
def universities_page():
    return page("universities.html")


@app.get("/university.html", include_in_schema=False)
def university_page():
    return page("university.html")


@app.get("/goals.html", include_in_schema=False)
def goals_page():
    return page("goals.html")


@app.get("/portfolio.html", include_in_schema=False)
def portfolio_page():
    return page("portfolio.html")


opportunities.register(app, db, current_user)


@app.get("/opportunities.html", include_in_schema=False)
def opportunities_page():
    return page("opportunities.html")


app.mount("/css", StaticFiles(directory=str(ROOT / "css")), name="css")
app.mount("/js", StaticFiles(directory=str(ROOT / "js")), name="js")
