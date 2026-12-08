"""Export the published catalog to SQLite statements without exporting private records."""

import argparse
import json
from pathlib import Path
import subprocess
import unicodedata
from urllib.parse import urlparse
from urllib.request import urlopen


def json_text(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def sql_string(value):
    return "'" + str(value).replace("'", "''") + "'"


def fold(value):
    text = unicodedata.normalize("NFD", value.lower()).replace("đ", "d")
    return "".join(char for char in text if unicodedata.category(char)[0] != "M")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="http://127.0.0.1:18100")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("psql", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if not args.psql or urlparse(args.api).hostname not in ("localhost", "127.0.0.1", "::1"):
        parser.error("Provide a loopback API address and a psql command.")

    # IDs are strings in the application and must remain lossless in SQLite and JS.
    query = """SELECT coalesce(json_agg(json_build_array(
      q.test_id::text,q.question_id::text,q.correct_choice)), '[]'::json)
      FROM public.test_question q
      JOIN public.lesson_tests t ON t.id=q.test_id
      JOIN public.courses c ON c.id=t.course_id
      WHERE c.is_published AND NOT c.requires_approval;"""
    keys = subprocess.run(
        [*args.psql, "-X", "-w", "-At", "-v", "ON_ERROR_STOP=1", "-c", query],
        check=True, capture_output=True, encoding="utf-8",
    )
    answers = {(test, question): index for test, question, index in json.loads(keys.stdout)}

    def fetch(path):
        with urlopen(args.api.rstrip("/") + path, timeout=30) as response:
            return json.load(response)

    statements = [
        "DELETE FROM public_bundled_files;",
        "DELETE FROM public_practice_answers;",
        "DELETE FROM public_responses;",
        "DELETE FROM public_courses;",
    ]

    def insert(table, *values):
        statements.append(f"INSERT INTO {table} VALUES ({','.join(map(sql_string, values))});")

    def add_response(path, body):
        insert("public_responses", path, json_text(body))

    def add_resources(path):
        files = fetch(path)
        # The production upload store needs a separate Cloudflare object binding.
        available = []
        for file in files:
            if file["originalName"] == "bang-chi-tieu-mau.csv":
                available.append(file)
                item = (file["url"], "/materials/bang-chi-tieu-mau.csv",
                        file["originalName"], file["mimeType"])
                if item not in bundled_files:
                    bundled_files.add(item)
                    insert("public_bundled_files", *item)
        add_response(path, available)

    page = 0
    count = 0
    lesson_count = 0
    quiz_count = 0
    bundled_files = set()
    while True:
        listing = fetch("/api/courses?size=100&sort=sampleCatalogPosition,asc&sort=chapterNumber,asc"
                        f"&sort=createdAt,desc&page={page}")
        for course in listing["content"]:
            if not course["isPublished"]:
                continue
            author = course.get("author") or {}
            course["author"] = {key: author.get(key) for key in ("id", "displayName", "avatarUrl", "username")}
            course["thumbnailUrl"] = None
            course_id = course["id"]
            path = "/api/courses/" + course_id
            insert("public_courses", course_id, fold(course["title"]),
                   fold(author.get("displayName") or ""), int(course["requiresApproval"]),
                   count, json_text(course))
            add_response(path, course)
            count += 1
            if course["requiresApproval"]:
                continue
            modules = fetch(path + "/modules")
            add_response(path + "/modules", modules)
            add_resources(path + "/resources")
            for lesson in (lesson for module in modules for lesson in module["lessons"]):
                lesson_id = lesson["id"]
                lesson_path = "/api/lessons/" + lesson_id
                add_response(lesson_path, fetch(lesson_path))
                add_resources(lesson_path + "/resources")
                lesson_count += 1
                if lesson["type"] == "test":
                    quiz_path = "/api/practice-quizzes/" + lesson_id
                    questions = fetch(quiz_path)
                    for question in questions:
                        question.pop("correctChoice", None)
                        answer = answers[(lesson_id, question["id"])]
                        if not 0 <= answer < len(question["choices"]):
                            raise ValueError(f"Invalid answer for question {question['id']}")
                        insert("public_practice_answers", lesson_id, question["id"], answer, len(question["choices"]))
                    add_response(quiz_path, questions)
                    quiz_count += 1
        if listing["last"]:
            break
        page += 1

    if not count:
        raise ValueError("The source catalog is empty; keeping the previous snapshot.")
    args.output.write_text("\n".join(statements) + "\n", encoding="utf-8")
    print(f"Exported {count} published courses, {lesson_count} public lessons, "
          f"{quiz_count} practice quizzes and {len(bundled_files)} bundled files.")


if __name__ == "__main__":
    main()
