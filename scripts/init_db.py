"""Схеманы қосады (кестелер мен деректер жойылмайды). Қолданылуы: python scripts/init_db.py --yes"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
import main  # noqa: E402
import opportunities  # noqa: E402

target = main.DATABASE_URL.split("@")[-1].split("?")[0] if main.DATABASE_URL else f"{main.DB_HOST}/{main.DB_NAME}"
print("Дерекқор:", target)
if "--yes" not in sys.argv:
    sys.exit("Ештеңе өзгертілмеді. Растау үшін --yes қосыңыз.")
main.init_db()
opportunities.seed(main.db)  # 12 каталог жазбасын қосады/жаңартады
print("Дайын.")
