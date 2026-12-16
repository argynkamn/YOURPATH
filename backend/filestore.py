"""Құжат қоймасы: локалда backend/storage, production-да Supabase Storage (жеке bucket).
Кілт форматы бірдей ("<user_id>/<uuid>.<ext>"), сондықтан дерекқордағы file_path өзгермейді.
SUPABASE_SECRET_KEY тек серверде қолданылады."""
import os
from pathlib import Path
from urllib.parse import quote

import httpx

import config

ROOT = Path(__file__).resolve().parent / "storage"
TIMEOUT = httpx.Timeout(30.0, connect=10.0)


def is_remote():
    if config.STORAGE_BACKEND == "supabase":
        return True
    if config.STORAGE_BACKEND != "local" or config.ON_VERCEL:
        raise RuntimeError("STORAGE_BACKEND: Vercel-де supabase, локалда local немесе supabase")
    return False


def bucket():
    return os.getenv("SUPABASE_BUCKET") or "yourpath-documents"


def base():
    return os.environ["SUPABASE_URL"].rstrip("/") + "/storage/v1"


def headers(extra=None):
    key = os.environ["SUPABASE_SECRET_KEY"]
    result = {"apikey": key, **(extra or {})}
    if not key.startswith("sb_"):  # ескі service_role (JWT) кілті Authorization тақырыбын да қажет етеді
        result["Authorization"] = "Bearer " + key
    return result


def path_of(key):
    return f"{quote(bucket())}/{quote(key)}"


def request(method, path, extra=None, **kwargs):
    return httpx.request(method, base() + path, headers=headers(extra), timeout=TIMEOUT, **kwargs)


def missing(response):
    if response.status_code == 404:
        return True
    if response.status_code != 400:
        return False
    try:
        body = response.json()
    except ValueError:
        return response.request.method == "HEAD"  # HEAD жауабында мәтін болмайды
    return str(body.get("statusCode")) == "404" or body.get("error") == "not_found"


def save(key, data, mime):
    if is_remote():
        request("POST", "/object/" + path_of(key), {"Content-Type": mime}, content=data).raise_for_status()
    else:
        (ROOT / key).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / key).write_bytes(data)


def delete(key):
    try:
        if is_remote():
            request("DELETE", "/object/" + quote(bucket()), json={"prefixes": [key]}).raise_for_status()
        else:
            (ROOT / key).unlink()
    except Exception as exc:  # файл қалып қойса, деректер жоғалмайды
        print("filestore delete failed:", type(exc).__name__)


def stream(key):
    """Файл бөліктерінің итераторы, табылмаса None."""
    if not is_remote():
        path = (ROOT / key).resolve()
        if ROOT.resolve() not in path.parents or not path.is_file():
            return None
        return iter([path.read_bytes()])
    client = httpx.Client(timeout=TIMEOUT)
    try:
        response = client.send(client.build_request(
            "GET", f"{base()}/object/authenticated/{path_of(key)}", headers=headers()), stream=True)
        if response.status_code != 200:
            response.read()
            if missing(response):
                client.close()
                return None
            response.raise_for_status()
            raise RuntimeError("Supabase Storage: күтпеген жауап")
    except Exception:
        client.close()
        raise

    def chunks():
        try:
            yield from response.iter_bytes(65536)
        finally:
            response.close()
            client.close()

    return chunks()


def upload_url(key):
    """Бір файлды бір жолға жүктеуге арналған уақытша URL (құпия кілтсіз)."""
    response = request("POST", "/object/upload/sign/" + path_of(key))
    response.raise_for_status()
    return base() + response.json()["url"]


def size_of(key):
    response = request("HEAD", "/object/authenticated/" + path_of(key), {"Accept-Encoding": "identity"})
    if missing(response):
        return None
    response.raise_for_status()
    return int(response.headers["content-length"])


def move(src, dst):
    request("POST", "/object/move", json={
        "bucketId": bucket(), "sourceKey": src, "destinationKey": dst}).raise_for_status()
