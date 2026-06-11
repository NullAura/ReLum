from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
import base64
import hashlib
import html
import hmac
import os
import sqlite3


DB_PATH = Path(os.environ.get("RELUM_SQLI_DB_PATH", "/data/relum_sqli.db"))
SEED_PATH = Path(os.environ.get("RELUM_SQLI_SEED_PATH", "/seed/001-init.sql"))
HOST = "0.0.0.0"
PORT = int(os.environ.get("RELUM_SQLI_PORT", "80"))
SESSION_SECRET = os.environ.get("RELUM_SQLI_SESSION_SECRET", "relum-local-training-secret").encode("utf-8")


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as connection:
        if SEED_PATH.exists():
            connection.executescript(SEED_PATH.read_text(encoding="utf-8"))


def query_user(username, password):
    sql = (
        "SELECT username, email, role, flag FROM users "
        f"WHERE username = '{username}' AND password = '{password}' LIMIT 1"
    )
    with sqlite3.connect(DB_PATH) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(sql).fetchone()
    return sql, row


def list_users():
    with sqlite3.connect(DB_PATH) as connection:
        connection.row_factory = sqlite3.Row
        return connection.execute(
            "SELECT id, username, email, role, flag FROM users ORDER BY id"
        ).fetchall()


def encode_session(username, role):
    identity = f"{username}|{role}"
    signature = hmac.new(SESSION_SECRET, identity.encode("utf-8"), hashlib.sha256).hexdigest()
    raw = f"{identity}|{signature}".encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def decode_session(value):
    if not value:
        return None

    try:
        padding = "=" * (-len(value) % 4)
        username, role, signature = base64.urlsafe_b64decode(f"{value}{padding}").decode("utf-8").split("|", 2)
        identity = f"{username}|{role}"
        expected = hmac.new(SESSION_SECRET, identity.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        return {"username": username, "role": role}
    except (ValueError, UnicodeDecodeError):
        return None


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
    a {{ color: #6bd6ff; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 14px; }}
    th, td {{ border-bottom: 1px solid #27373a; padding: 9px 6px; text-align: left; }}
    th {{ color: #8ca3ad; font-weight: 600; }}
    nav {{ display: flex; gap: 12px; margin-bottom: 16px; }}
    code {{ display: block; overflow-x: auto; margin-top: 12px; color: #8adf3d; background: #071014; padding: 12px; }}
    .error {{ color: #ffb84d; }}
    .muted {{ color: #8ca3ad; }}
  </style>
</head>
<body><main>{body}</main></body>
</html>"""


class Handler(BaseHTTPRequestHandler):
    def send_html(self, status, body, headers=None):
        payload = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(payload)

    def current_session(self):
        cookie = self.headers.get("Cookie", "")
        for item in cookie.split(";"):
            name, _, value = item.strip().partition("=")
            if name == "relum_session":
                return decode_session(value)
        return None

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/health":
            self.send_html(HTTPStatus.OK, "ok")
            return
        if path in ("/", "/login"):
            self.render_login()
            return
        if path == "/dashboard":
            self.render_dashboard()
            return
        if path == "/admin/users":
            self.render_admin_users()
            return
        if path == "/logout":
            self.send_html(
                HTTPStatus.OK,
                page("Logged out", '<h1>Logged out</h1><p><a href="/login">Back to login</a></p>'),
                {"Set-Cookie": "relum_session=; Path=/; Max-Age=0; SameSite=Lax"},
            )
            return
        self.render_login()

    def do_POST(self):
        path = urlparse(self.path).path
        if path != "/login":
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
            session = encode_session(row["username"], row["role"])
            self.send_html(HTTPStatus.OK, page(
                "Logged in",
                f"""<section>
<h1>Welcome, {html.escape(row['username'])}</h1>
<p>Role: {html.escape(row['role'])}</p>
<p>Email: {html.escape(row['email'])}</p>
<p>Flag: <strong>{html.escape(flag)}</strong></p>
<p><a href="/dashboard">Open dashboard</a></p>
<code>{html.escape(sql)}</code>
</section>""",
            ), {"Set-Cookie": f"relum_session={session}; Path=/; SameSite=Lax"})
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

    def render_dashboard(self):
        session = self.current_session()
        if not session:
            self.send_html(HTTPStatus.UNAUTHORIZED, page(
                "Login required",
                '<h1>Login required</h1><p><a href="/login">Back to login</a></p>',
            ))
            return

        admin_link = '<a href="/admin/users">User management</a>' if session["role"] == "admin" else '<span class="muted">User management requires admin role</span>'
        self.send_html(HTTPStatus.OK, page(
            "Dashboard",
            f"""<nav><a href="/login">Login</a><a href="/logout">Logout</a></nav>
<section>
  <h1>Dashboard</h1>
  <p>Current user: <strong>{html.escape(session['username'])}</strong></p>
  <p>Current role: <strong>{html.escape(session['role'])}</strong></p>
  <p>{admin_link}</p>
  <p class="muted">Use this page to confirm whether the login bypass only changed authentication state or reached admin-only scope.</p>
</section>""",
        ))

    def render_admin_users(self):
        session = self.current_session()
        if not session:
            self.send_html(HTTPStatus.UNAUTHORIZED, page(
                "Login required",
                '<h1>Login required</h1><p><a href="/login">Back to login</a></p>',
            ))
            return
        if session["role"] != "admin":
            self.send_html(HTTPStatus.FORBIDDEN, page(
                "Forbidden",
                '<h1>Forbidden</h1><p>This page requires admin role.</p><p><a href="/dashboard">Back to dashboard</a></p>',
            ))
            return

        rows = "\n".join(
            "<tr>"
            f"<td>{user['id']}</td>"
            f"<td>{html.escape(user['username'])}</td>"
            f"<td>{html.escape(user['email'])}</td>"
            f"<td>{html.escape(user['role'])}</td>"
            f"<td>{html.escape(user['flag'] or '')}</td>"
            "</tr>"
            for user in list_users()
        )
        self.send_html(HTTPStatus.OK, page(
            "User management",
            f"""<nav><a href="/dashboard">Dashboard</a><a href="/logout">Logout</a></nav>
<section>
  <h1>User management</h1>
  <p class="muted">This admin-only page intentionally exposes sample training data for impact analysis.</p>
  <table>
    <thead><tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Flag</th></tr></thead>
    <tbody>{rows}</tbody>
  </table>
</section>""",
        ))

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
