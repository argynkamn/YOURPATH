CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    login         VARCHAR(30)  NOT NULL UNIQUE,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash TEXT         NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64)    PRIMARY KEY,
    user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS user_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(120) NOT NULL DEFAULT '',
    status VARCHAR(20) DEFAULT '',
    grade VARCHAR(20) DEFAULT '',
    country VARCHAR(100) DEFAULT '',
    school VARCHAR(120) DEFAULT '',
    gpa VARCHAR(10) DEFAULT '',
    english VARCHAR(10) DEFAULT '',
    ielts VARCHAR(10) DEFAULT '',
    toefl VARCHAR(10) DEFAULT '',
    sat VARCHAR(10) DEFAULT '',
    achievements VARCHAR(500) DEFAULT '',
    specialty VARCHAR(80) DEFAULT '',
    countries TEXT[] DEFAULT ARRAY[]::TEXT[],
    level VARCHAR(30) DEFAULT '',
    year VARCHAR(4) DEFAULT '',
    budget VARCHAR(20) DEFAULT '',
    funding VARCHAR(20) DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Университеттерді My Goals тізімінде сақтау
CREATE TABLE IF NOT EXISTS user_goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    university_id INTEGER NOT NULL,
    note VARCHAR(300) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, university_id)
);

CREATE INDEX IF NOT EXISTS idx_user_goals_user ON user_goals(user_id);

-- Құжат күйі енді тек Portfolio-дан анықталады: қолмен белгілеу және «тапсырмалар» алынып тасталды

-- Portfolio: пайдаланушының құжаттары (бір құжат бір рет сақталады, көптеген мақсатқа қолданылады).
-- Файлдың өзі дерекқорда сақталмайды: тек метадеректер және жеке (жария емес) қоймадағы жол немесе сыртқы сілтеме.
CREATE TABLE IF NOT EXISTS portfolio_documents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(30) NOT NULL,
    title VARCHAR(120) NOT NULL,
    storage VARCHAR(10) NOT NULL CHECK (storage IN ('file', 'link')),
    url TEXT,
    file_path TEXT,
    is_extra BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK ((storage = 'link' AND url IS NOT NULL) OR (storage = 'file' AND file_path IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_portfolio_user ON portfolio_documents(user_id);

-- Portfolio: файлдың түпнұсқа аты, көлемі және түрі
ALTER TABLE portfolio_documents ADD COLUMN IF NOT EXISTS file_name VARCHAR(200);
ALTER TABLE portfolio_documents ADD COLUMN IF NOT EXISTS file_size INTEGER;
ALTER TABLE portfolio_documents ADD COLUMN IF NOT EXISTS mime VARCHAR(100);

-- Мүмкіндіктер каталогы
CREATE TABLE IF NOT EXISTS opportunities (id SERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, category VARCHAR(100), organization VARCHAR(255), country VARCHAR(100), city VARCHAR(100), short_description TEXT, full_description TEXT, benefits TEXT, eligibility TEXT, education_requirement TEXT, language_requirement TEXT, required_documents TEXT, source_url TEXT, application_url TEXT, keywords TEXT, goal TEXT, stages TEXT, action TEXT, age_requirement VARCHAR(255), cost VARCHAR(255), funding_type VARCHAR(100), duration VARCHAR(100), age_groups VARCHAR(100), country_code VARCHAR(100),
    format VARCHAR(50), status VARCHAR(50), start_date DATE, end_date DATE,
    deadline TIMESTAMPTZ, opens_at TIMESTAMPTZ, last_verified DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());


-- Safe compatibility migration for existing opportunities tables.
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS title VARCHAR(255);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS category VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS organization VARCHAR(255);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS country VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS short_description TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS full_description TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS benefits TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS eligibility TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS age_requirement VARCHAR(255);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS education_requirement TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS language_requirement TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS required_documents TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS cost VARCHAR(255);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS funding_type VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS deadline TIMESTAMPTZ;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS duration VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS format VARCHAR(50);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS status VARCHAR(50);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS application_url TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS country_code VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS age_groups VARCHAR(100);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS keywords TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS goal TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS stages TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS opens_at TIMESTAMPTZ;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS action TEXT;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS last_verified DATE;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Safe opportunities nullability migration. Keep the program identity and
-- descriptions required; dates, locations, URLs and other details are optional.
ALTER TABLE opportunities ALTER COLUMN title SET NOT NULL;
ALTER TABLE opportunities ALTER COLUMN category SET NOT NULL;
ALTER TABLE opportunities ALTER COLUMN organization SET NOT NULL;
ALTER TABLE opportunities ALTER COLUMN short_description SET NOT NULL;
ALTER TABLE opportunities ALTER COLUMN full_description SET NOT NULL;
ALTER TABLE opportunities ALTER COLUMN status SET NOT NULL;
ALTER TABLE opportunities ALTER COLUMN country DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN city DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN benefits DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN eligibility DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN age_requirement DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN education_requirement DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN language_requirement DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN required_documents DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN cost DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN funding_type DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN start_date DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN end_date DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN deadline DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN duration DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN format DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN source_url DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN application_url DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN country_code DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN age_groups DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN keywords DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN goal DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN stages DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN opens_at DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN action DROP NOT NULL;
ALTER TABLE opportunities ALTER COLUMN last_verified DROP NOT NULL;
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'opportunities' AND column_name = 'details'
    ) THEN
        ALTER TABLE opportunities ALTER COLUMN details DROP NOT NULL;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS user_saved_opportunities (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id INTEGER NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, opportunity_id));

-- Электрондық пошта арқылы кіру: login міндетті емес (ескі тіркелгілер сақталады)
ALTER TABLE users ALTER COLUMN login DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (lower(email));
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS conditions TEXT;

-- Кіру әрекеттерін шектеу
CREATE TABLE IF NOT EXISTS login_attempts (email_hash CHAR(64) NOT NULL, attempted_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts(email_hash);
