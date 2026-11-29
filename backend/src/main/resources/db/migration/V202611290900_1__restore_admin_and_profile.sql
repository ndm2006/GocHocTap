ALTER TABLE users
    ADD COLUMN username TEXT NOT NULL
        DEFAULT ('user_' || left(replace(gen_random_uuid()::TEXT, '-', ''), 24)),
    ADD CONSTRAINT uq_users_username UNIQUE (username),
    ADD CONSTRAINT ck_users_username CHECK (username ~ '^[a-z0-9_]{3,30}$');

INSERT INTO roles (name, permissions, description) VALUES
    ('admin', 0x01, 'Manage user roles and profiles');
