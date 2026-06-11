DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  flag TEXT
);

INSERT INTO users (username, password, role, flag) VALUES
  ('admin', 'correct-horse-battery-staple', 'admin', 'RL{demo_flag}'),
  ('alice', 'alice-password', 'student', NULL),
  ('bob', 'bob-password', 'student', NULL);
