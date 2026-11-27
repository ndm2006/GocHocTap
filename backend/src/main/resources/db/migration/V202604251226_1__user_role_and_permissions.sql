CREATE TABLE roles (
    name TEXT PRIMARY KEY NOT NULL,
    permissions BIGINT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE user_role (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_name TEXT NOT NULL REFERENCES roles(name) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_name),
    UNIQUE (user_id)
);



INSERT INTO roles (name, permissions, description) VALUES
    ('teacher', 0x32, 'Manage own courses and quizzes'),
    ('student', 0x24, 'Request enrollment and take quizzes');

CREATE TRIGGER tr_roles_updated_at BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER tr_user_role_updated_at BEFORE UPDATE ON user_role
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
