CREATE TABLE role_audit (
    id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    actor_name TEXT NOT NULL,
    target_name TEXT NOT NULL,
    previous_roles TEXT NOT NULL,
    next_role TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
