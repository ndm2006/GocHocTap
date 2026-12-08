CREATE TABLE browser_sessions (
  browser_hash TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE tab_sessions (
  browser_hash TEXT NOT NULL REFERENCES browser_sessions(browser_hash) ON DELETE CASCADE,
  tab_id TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (browser_hash, tab_id)
) STRICT;

CREATE TABLE oauth_requests (
  state TEXT PRIMARY KEY NOT NULL,
  browser_hash TEXT NOT NULL REFERENCES browser_sessions(browser_hash) ON DELETE CASCADE,
  tab_id TEXT NOT NULL,
  verifier TEXT NOT NULL,
  nonce TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE INDEX browser_sessions_expiry ON browser_sessions (expires_at);
CREATE INDEX oauth_requests_expiry ON oauth_requests (expires_at);
