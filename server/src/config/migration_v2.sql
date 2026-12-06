BEGIN;

-- 1. Ավելացնում ենք նոր metadata դաշտերը courses աղյուսակում
-- PostgreSQL 11+-ում NOT NULL DEFAULT-ը կատարվում է ակնթարթորեն (O(1) metadata update)՝ առանց աղյուսակը rewrite անելու
ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS category VARCHAR(50) NOT NULL DEFAULT 'Backend',
    ADD COLUMN IF NOT EXISTS level VARCHAR(30) NOT NULL DEFAULT 'Intermediate',
    ADD COLUMN IF NOT EXISTS tech_stack TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS duration_hours NUMERIC(4,1) NOT NULL DEFAULT 10.0;

-- 2. Defense-in-Depth. Data Integrity CHECK constraints հենց բազայի մակարդակում
-- Նույնիսկ եթե ինչ-որ սկրիպտ շրջանցի Express-ի validation-ը, PostgreSQL-ը թույլ չի տա անվավեր արժեք
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_courses_category'
    ) THEN
        ALTER TABLE courses
            ADD CONSTRAINT chk_courses_category
            CHECK (category IN ('Frontend', 'Backend', 'System Design', 'DevOps', 'CS Core'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_courses_level'
    ) THEN
        ALTER TABLE courses
            ADD CONSTRAINT chk_courses_level
            CHECK (level IN ('Beginner', 'Intermediate', 'Advanced'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_courses_duration_positive'
    ) THEN
        ALTER TABLE courses
            ADD CONSTRAINT chk_courses_duration_positive
            CHECK (duration_hours > 0);
    END IF;
END $$;

-- 3. Ստեղծում ենք lesson_completions աղյուսակը դասերի առաջընթացի համար
-- UNIQUE (user_id, lesson_id) սահմանափակումը երաշխավորում է Idempotency (ON CONFLICT DO NOTHING)
CREATE TABLE IF NOT EXISTS lesson_completions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_lesson_completions_user_lesson UNIQUE (user_id, lesson_id)
);

-- 4. B-Tree ինդեքսներ արագ ֆիլտրման և user-ի առաջընթացի հաշվարկի համար
CREATE INDEX IF NOT EXISTS idx_courses_category
    ON courses (category);

CREATE INDEX IF NOT EXISTS idx_lesson_completions_user_id
    ON lesson_completions (user_id);

COMMIT;

