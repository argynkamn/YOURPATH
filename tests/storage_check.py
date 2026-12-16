"""Тек тест bucket-іне: python tests/storage_check.py (SUPABASE_* орнатылған болуы керек)."""
import os, sys, uuid, requests, httpx
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
os.environ["STORAGE_BACKEND"] = "supabase"
import filestore as f
bad = []
def ok(n, c):
    print("PASS" if c else "FAIL", n); c or bad.append(n)
k, k2, data = f"check/{uuid.uuid4().hex}.pdf", f"check/{uuid.uuid4().hex}.pdf", b"%PDF" + os.urandom(100000)
ok("missing size", f.size_of(k) is None)
ok("missing stream", f.stream(k) is None)
url = f.upload_url(k)
ok("signed URL has no secret", os.environ["SUPABASE_SECRET_KEY"] not in url)
ok("signed PUT without key", requests.put(url, data=data, headers={"Content-Type": "application/pdf"}).ok)
ok("signed URL cannot overwrite", not requests.put(url, data=b"x", headers={"Content-Type": "application/pdf"}).ok)
ok("size", f.size_of(k) == len(data))
ok("download", b"".join(f.stream(k)) == data)
ok("no public access", not requests.get(f"{f.base()}/object/public/{f.path_of(k)}").ok)
ok("no anonymous access", not requests.get(f"{f.base()}/object/authenticated/{f.path_of(k)}").ok)
f.move(k, k2)
ok("move", f.size_of(k) is None and f.size_of(k2) == len(data))
f.delete(k2)
ok("delete", f.size_of(k2) is None)
os.environ["SUPABASE_SECRET_KEY"] = "sb_secret_wrong"
try:
    f.upload_url(k); ok("wrong key raises", False)
except httpx.HTTPStatusError:
    ok("wrong key raises", True)
print("FAILED:", bad) if bad else print("ALL PASSED")
sys.exit(bool(bad))
