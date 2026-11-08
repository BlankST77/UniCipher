CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Apply the username-only user schema to existing databases as well.
ALTER TABLE users DROP COLUMN IF EXISTS full_name RESTRICT;

-- Existing databases may still contain the old email column. Make it optional
-- without deleting previously stored values; new databases do not create it.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'email'
    ) THEN
        ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS cipher_algorithms (
    algorithm_id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL,
    category VARCHAR(80) NOT NULL,
    requires_key BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS cipher_algorithms_display_name_key
    ON cipher_algorithms (display_name);
ALTER TABLE cipher_algorithms DROP COLUMN IF EXISTS slug RESTRICT;

CREATE TABLE IF NOT EXISTS saved_keys (
    key_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    algorithm_id SMALLINT NOT NULL REFERENCES cipher_algorithms(algorithm_id) ON DELETE RESTRICT,
    key_name VARCHAR(100) NOT NULL,
    plaintext TEXT NOT NULL,
    ciphertext TEXT NOT NULL,
    key_value TEXT,
    is_favourite BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS saved_keys_user_created_idx ON saved_keys (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS saved_keys_user_favourite_idx
    ON saved_keys (user_id, created_at DESC) WHERE is_favourite;
