"""Жергілікті тест: python tests/e2e.py (бос ТЕСТ дерекқоры керек; production-ға қарсы іске қоспаңыз)."""
import os, sys, uuid, requests
B = os.getenv("BASE_URL", "http://127.0.0.1:8000")
assert "127.0.0.1" in B or "localhost" in B, "тек локал"
fails = []
def ok(name, cond):
    print("PASS" if cond else "FAIL", name)
    if not cond: fails.append(name)

def user():
    email, pw = f"t{uuid.uuid4().hex[:8]}@example.com", "Passw0rd1"
    r = requests.post(B + "/api/register", json={"full_name": "Test", "email": email, "password": pw, "password2": pw})
    ok("register", r.status_code == 201)
    r = requests.post(B + "/api/login", json={"email": email, "password": pw})
    ok("login", r.status_code == 200)
    return email, {"Authorization": "Bearer " + r.json()["token"]}

def upload(h, data, method="post", path="/api/portfolio/documents", category="cv"):
    s = requests.post(B + "/api/portfolio/uploads", headers=h, json={"file_name": "Құжат.pdf", "size": len(data)}).json()
    form = {"category": category, "title": "", "storage": "file"}
    files = None
    if s["mode"] == "direct":
        ok("direct PUT", requests.put(s["url"], data=data, headers={"Content-Type": s["content_type"]}).status_code == 200)
        form.update(upload_key=s["key"], file_name="Құжат.pdf")
        files = {k: (None, v) for k, v in form.items()}
        return getattr(requests, method)(B + path, headers=h, files=files), s["key"]
    return getattr(requests, method)(B + path, headers=h, data=form, files={"file": ("Құжат.pdf", data)}), None

for p in ["/", "/index.html", "/login.html", "/register.html", "/profile.html", "/universities.html", "/university.html?id=1",
          "/goals.html", "/portfolio.html", "/opportunities.html", "/css/style.css", "/js/auth.js", "/js/portfolio.js"]:
    ok("page " + p, requests.get(B + p).status_code == 200)
for p in ["/.env", "/backend/config.py", "/backend/storage/1/x.pdf", "/css/../backend/config.py"]:
    ok("hidden " + p, requests.get(B + p).status_code == 404)

email, a = user()
_, b = user()
ok("me", requests.get(B + "/api/me", headers=a).json()["email"] == email)
ok("no token 401", requests.get(B + "/api/profile").status_code == 401)
prof = {"full_name": "Aru", "country": "KZ", "countries": ["KZ"], "gpa": "4.5"}
ok("profile save", requests.put(B + "/api/profile", headers=a, json=prof).status_code == 200)
prof["country"] = "US"
requests.put(B + "/api/profile", headers=a, json=prof)
ok("profile edit", requests.get(B + "/api/profile", headers=a).json()["profile"]["country"] == "US")
ok("profile isolation", requests.get(B + "/api/profile", headers=b).json()["profile"] is None)
ok("profile too long rejected", requests.put(B + "/api/profile", headers=a, json={"gpa": "x" * 50}).status_code == 422)
ok("goal save", requests.put(B + "/api/goals/1", headers=a, json={"note": "n"}).status_code == 200)
ok("goal isolation", requests.get(B + "/api/goals", headers=b).json()["goals"] == [])
ok("goal delete", requests.delete(B + "/api/goals/1", headers=a).status_code == 200)
items = requests.get(B + "/api/opportunities").json()["items"]
ok("opportunities list", len(items) == 12)
o = f"/api/opportunities/{items[0]['id']}"
ok("opportunity detail", requests.get(B + o).status_code == 200)
ok("opportunity save", requests.post(B + o + "/save", headers=a).status_code == 200)
ok("saved count", requests.get(B + "/api/opportunities/saved/count", headers=a).json()["count"] == 1)
ok("opportunity unsave", requests.delete(B + o + "/save", headers=a).status_code == 200)

data = b"%PDF-1.4\n" + os.urandom(6 * 1024 * 1024)
r, key = upload(a, data)
ok("upload 6MB", r.status_code == 201)
doc = r.json()["document"]
u = f"{B}/api/portfolio/documents/{doc['id']}"
ok("view/download bytes equal", requests.get(u + "/file", headers=a).content == data)
ok("foreign file 404", requests.get(u + "/file", headers=b).status_code == 404)
ok("foreign delete 404", requests.delete(u, headers=b).status_code == 404)
ok("foreign list empty", requests.get(B + "/api/portfolio/documents", headers=b).json()["documents"] == [])
if key:
    r = requests.post(B + "/api/portfolio/documents", headers=b, files={k: (None, v) for k, v in
        {"category": "cv", "storage": "file", "upload_key": key, "file_name": "a.pdf"}.items()})
    ok("foreign upload key rejected", r.status_code == 400)
r, _ = upload(a, b"%PDF-new", "put", f"/api/portfolio/documents/{doc['id']}")
ok("replace", r.status_code == 200 and requests.get(u + "/file", headers=a).content == b"%PDF-new")
ok("delete doc", requests.delete(u, headers=a).status_code == 200)
ok("oversize rejected", requests.post(B + "/api/portfolio/uploads", headers=a, json={"file_name": "a.pdf", "size": 11 * 1024 * 1024}).status_code == 400)
ok("logout", requests.post(B + "/api/logout", headers=a).status_code == 200)
ok("token dead", requests.get(B + "/api/me", headers=a).status_code == 401)
codes = [requests.post(B + "/api/login", json={"email": email, "password": "bad"}).status_code for _ in range(11)]
ok("login throttled", codes[-1] == 429)
print("FAILED:", fails) if fails else print("ALL PASSED")
sys.exit(bool(fails))
