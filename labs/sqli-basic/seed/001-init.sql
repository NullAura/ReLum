DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  flag TEXT
);

INSERT INTO users (username, password, email, role, flag) VALUES
  ('admin', 'correct-horse-battery-staple', 'admin@relum.local', 'admin', 'RL{demo_flag}'),
  ('alice', 'alice-password', 'alice@relum.local', 'student', NULL),
  ('bob', 'bob-password', 'bob@relum.local', 'student', NULL);
