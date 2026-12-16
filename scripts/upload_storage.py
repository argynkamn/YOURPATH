"""backend/storage файлдарын bucket-ке көшіреді. Әдепкіде тек тізім; --apply жүктейді.
Локал файлдар жойылмайды, bucket-тегі файлдар қайта жазылмайды."""
import mimetypes
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
import config  # noqa: E402,F401
import filestore  # noqa: E402

apply = "--apply" in sys.argv
if apply and not filestore.is_remote():
    sys.exit("STORAGE_BACKEND=supabase орнатыңыз.")
failed = 0
for path in sorted(p for p in filestore.ROOT.rglob("*") if p.is_file()):
    key = path.relative_to(filestore.ROOT).as_posix()
    size = path.stat().st_size
    remote = filestore.size_of(key) if apply else None
    if not apply:
        state = "жүктелуі керек (dry-run)"
    elif remote == size:
        state = "бар"
    elif remote is not None:
        state, failed = "ҚАЙШЫЛЫҚ: көлемі басқа", failed + 1
    else:
        filestore.save(key, path.read_bytes(), mimetypes.guess_type(key)[0] or "application/octet-stream")
        ok = filestore.size_of(key) == size
        state, failed = ("жүктелді" if ok else "ҚАТЕ"), failed + (not ok)
    print(key, size, state)
sys.exit(1 if failed else 0)
