"""Populate or refresh the 12 built-in YOURPATH opportunities in the configured database.

Run from the repository root:
    python scripts/seed_opportunities.py

This script changes only rows in the opportunities table. It does not apply schema.sql,
delete tables, alter users, or touch saved-opportunity relationships.
"""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
sys.path.insert(0, str(BACKEND))

import main  # noqa: E402
import opportunities  # noqa: E402


def main_cli():
    if not main.DATABASE_URL and not main.DB_PASSWORD:
        raise SystemExit(
            "Database credentials are missing. Set DATABASE_URL (recommended) "
            "or DB_PASSWORD in your local environment/.env."
        )

    print("Checking target database configuration...")
    # Never print the connection string, username, host, or password.
    with main.db() as cur:
        cur.execute(
            """
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = 'opportunities'
            """
        )
        existing = {row["column_name"] for row in cur.fetchall()}

    if not existing:
        raise SystemExit(
            "Table 'opportunities' was not found in the selected database. "
            "No data was changed. Confirm DATABASE_URL points to the intended Neon database "
            "and that backend/schema.sql has already been applied."
        )

    required = set(opportunities.COLS)
    missing = sorted(required - existing)
    if missing:
        raise SystemExit(
            "The opportunities table is missing required columns: "
            + ", ".join(missing)
            + ". No data was changed. Do not run destructive migrations; inspect schema first."
        )

    print("Applying the built-in catalog using idempotent ON CONFLICT updates...")
    opportunities.seed(main.db)

    with main.db() as cur:
        cur.execute("SELECT COUNT(*) AS count FROM opportunities")
        total = cur.fetchone()["count"]
        cur.execute(
            "SELECT COUNT(*) AS count FROM opportunities WHERE id = ANY(%s)",
            ([item["id"] for item in opportunities.SEED],),
        )
        seeded = cur.fetchone()["count"]

    print(f"Catalog rows present: {seeded}/12")
    print(f"Total rows in opportunities table: {total}")
    if seeded != 12:
        raise SystemExit("Verification failed: expected all 12 built-in records.")
    print("Done. Running this script again is safe; it updates the same 12 IDs.")


if __name__ == "__main__":
    main_cli()
