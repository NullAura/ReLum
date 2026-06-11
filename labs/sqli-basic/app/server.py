from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
import html
import os
import sqlite3


DB_PATH = Path(os.environ.get("RELUM_SQLI_DB_PATH", "/data/relum_sqli.db"))
SEED_PATH = Path(os.environ.get("RELUM_SQLI_SEED_PATH", "/seed/001-init.sql"))
HOST = "0.0.0.0"
PORT = int(os.environ.get("RELUM_SQLI_PORT", "80"))


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as connection:
        if SEED_PATH.exists():
            connection.executescript(SEED_PATH.read_text(encoding="utf-8"))


def query_user(username, password):
    sql = (
        "SELECT username, role, flag FROM users "
        f"WHERE username = '{username}' AND password = '{password}' LIMIT 1"
    )
    with sqlite3.connect(DB_PATH) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(sql).fetchone()
    return sql, row


def page(title, body):
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{html.escape(title)}</title>
  <style>
    body {{ margin: 0; background: #0b1113; color: #edf7fb; font-family: system-ui, sans-serif; }}
    main {{ max-width: 760px; margin: 0 auto; padding: 42px 18px; }}
    form, section {{ border: 1px solid #27373a; border-radius: 8px; background: #121d20; padding: 18px; }}
    label {{ display: grid; gap: 6px; margin-bottom: 12px; color: #8ca3ad; }}
    input {{ min-height: 38px; border: 1px solid #27373a; border-radius: 6px; background: #071014; color: #edf7fb; padding: 0 10px; }}
    button {{ min-height: 38px; border: 1px solid #28b8ff; border-radius: 6px; background: #123242; color: #edf7fb; padding: 0 14px; }}
    code {{ display: block; overflow-x: auto; margin-top: 12px; color: #8adf3d; background: #071014; padding: 12px; }}
    .error {{ color: #ffb84d; }}
  </style>
</head>
<body><main>{body}</main></body>
</html>"""


class Handler(BaseHTTPRequestHandler):
    def send_html(self, status, body):
        payload = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path == "/health":
            self.send_html(HTTPStatus.OK, "ok")
            return
        self.render_login()

    def do_POST(self):
        if self.path != "/login":
            self.send_html(HTTPStatus.NOT_FOUND, page("Not found", "<h1>Not found</h1>"))
            return

        length = int(self.headers.get("Content-Length", "0"))
        fields = parse_qs(self.rfile.read(length).decode("utf-8"))
        username = fields.get("username", [""])[0]
        password = fields.get("password", [""])[0]

        try:
            sql, row = query_user(username, password)
        except sqlite3.Error as error:
            self.send_html(HTTPStatus.OK, page(
                "SQL error",
                f"""<h1 class="error">SQL syntax error</h1>
<p>The local training app exposes SQL errors intentionally.</p>
<code>{html.escape(str(error))}</code>""",
            ))
            return

        if row:
            flag = row["flag"] or "No flag for this user."
            self.send_html(HTTPStatus.OK, page(
                "Logged in",
                f"""<section>
<h1>Welcome, {html.escape(row['username'])}</h1>
<p>Role: {html.escape(row['role'])}</p>
<p>Flag: <strong>{html.escape(flag)}</strong></p>
<code>{html.escape(sql)}</code>
</section>""",
            ))
            return

        self.send_html(HTTPStatus.OK, page(
            "Login failed",
            f"""<h1>Login failed</h1>
<p>Invalid username or password.</p>
<code>{html.escape(sql)}</code>
<p><a href="/login">Back to login</a></p>""",
        ))

    def render_login(self):
        self.send_html(HTTPStatus.OK, page(
            "ReLum SQLi Basic",
            """<h1>ReLum SQLi Basic</h1>
<p>This local lab intentionally uses unsafe SQL string concatenation for training.</p>
<form method="post" action="/login">
  <label>Username <input name="username" autocomplete="off" /></label>
  <label>Password <input name="password" type="password" /></label>
  <button type="submit">Login</button>
</form>""",
        ))

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
