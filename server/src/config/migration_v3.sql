ALTER TABLE enrollments
    ADD COLUMN IF NOT EXISTS last_lesson_id INTEGER REFERENCES lessons(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS last_tab VARCHAR(20) NOT NULL DEFAULT 'notes',
    ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_enrollments_user_last_accessed
    ON enrollments (user_id, last_accessed_at DESC);