"""Convert a consistent PostgreSQL snapshot to a fresh D1 application database."""

import argparse
import json
import os
from pathlib import Path
import sqlite3
import subprocess


# Foreign-key order in the application migration.
TABLES = (
    "users", "roles", "user_role", "files", "courses", "modules", "lessons",
    "lesson_blogs", "lesson_videos", "lesson_tests", "course_resources",
    "lesson_resources", "class_sections", "class_section_members", "enrollments",
    "course_access_requests", "lesson_completions", "test_question", "test_sessions",
    "announcements", "notifications", "practice_submissions", "push_subscription", "role_audit",
)
ROOT = Path(__file__).resolve().parents[2]
SCHEMA = ROOT / "frontend/worker/d1-live-migrations/0001_application.sql"
SERVICE_DIR = ROOT / "frontend/.wrangler"


def literal(db, value, affinity):
    if value is not None and affinity == "TEXT":
        if isinstance(value, (list, dict)):
            value = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        else:
            value = str(value)
    if isinstance(value, str) and "\0" in value:
        raise ValueError("NUL byte in exported text")
    return db.execute("SELECT quote(?)", (value,)).fetchone()[0]


def export(pg, output):
    # A single read-only transaction keeps courses, enrollments and completions in sync.
    sql = ["BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;", "SET LOCAL TIME ZONE 'UTC';"]
    sql.extend(f"SELECT coalesce(jsonb_agg(t), '[]'::jsonb) FROM public.{table} t;" for table in TABLES)
    sql.append("COMMIT;")
    result = subprocess.run(
        [*pg, "-X", "-w", "-qAt", "-v", "ON_ERROR_STOP=1"],
        input="\n".join(sql), encoding="utf-8", capture_output=True, check=True,
        env={**os.environ, "PGCLIENTENCODING": "UTF8"},
    )
    snapshots = [json.loads(line) for line in result.stdout.split("\n") if line.strip()]
    if len(snapshots) != len(TABLES) or not snapshots[0] or not snapshots[4]:
        raise ValueError("The application snapshot is incomplete")
    for file in snapshots[TABLES.index("files")]:
        if (file["provider"], file["provider_value"]) != ("bundled", "bang-chi-tieu-mau.csv"):
            raise ValueError("The snapshot includes a file whose contents must be migrated separately")

    with sqlite3.connect(":memory:") as db:
        db.execute("PRAGMA foreign_keys = ON")
        db.executescript(SCHEMA.read_text(encoding="utf-8"))
        statements = []
        counts = {}
        for table, rows in zip(TABLES, snapshots, strict=True):
            columns = {name: affinity for _, name, affinity, *_ in db.execute(f"PRAGMA table_info({table})")}
            fields = ",".join(f'"{name}"' for name in columns)
            for row in rows:
                if columns.keys() != row.keys():
                    raise ValueError(f"Unexpected columns in {table}")
                values = ",".join(literal(db, row[name], affinity) for name, affinity in columns.items())
                statement = f"INSERT INTO {table} ({fields}) VALUES ({values});"
                db.execute(statement)
                statements.append(statement)
            counts[table] = len(rows)
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise ValueError("SQLite foreign-key verification failed")
        # Refuse to overwrite a previous snapshot or generate anything in version control.
        with output.open("x", encoding="utf-8", newline="\n") as target:
            target.write("\n".join(statements) + "\n")
        return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("psql", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    output = args.output.resolve()
    if not output.is_relative_to(SERVICE_DIR.resolve()) or output.suffix != ".sql" or not args.psql:
        parser.error("Provide an unused SQL output under frontend/.wrangler and a psql command")
    try:
        print(json.dumps(export(args.psql, output), indent=2))
    except subprocess.CalledProcessError as error:
        raise SystemExit(f"PostgreSQL snapshot failed (psql status {error.returncode})") from None
    except sqlite3.Error:
        # D1 payload contains private data. Keep failed row values out of logs.
        raise SystemExit("Snapshot failed SQLite constraint validation") from None


if __name__ == "__main__":
    main()
