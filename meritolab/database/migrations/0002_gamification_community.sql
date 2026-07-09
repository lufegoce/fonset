-- ============================================================================
-- MeritoLab — Migración 0002: Gamificación, comunidad, microlearning,
-- analítica predictiva y cumplimiento de protección de datos.
-- ============================================================================

BEGIN;

CREATE TYPE achievement_kind AS ENUM ('STREAK', 'VOLUME', 'PRECISION', 'COMMUNITY', 'SPECIAL');
CREATE TYPE forum_post_status AS ENUM ('VISIBLE', 'FLAGGED', 'HIDDEN', 'DELETED');

-- ----------------------------------------------------------------------------
-- Gamificación: rachas, XP, logros, leaderboards
-- ----------------------------------------------------------------------------
CREATE TABLE user_stats (
    user_id             uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    xp_total            int NOT NULL DEFAULT 0,
    current_streak_days int NOT NULL DEFAULT 0,
    longest_streak_days int NOT NULL DEFAULT 0,
    last_activity_date  date,
    questions_answered  int NOT NULL DEFAULT 0,
    questions_correct   int NOT NULL DEFAULT 0,
    exams_completed     int NOT NULL DEFAULT 0,
    community_score     int NOT NULL DEFAULT 0,      -- puntos por respuestas útiles en foros
    updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE achievements (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            text NOT NULL UNIQUE,            -- ej: racha-7-dias, francotirador-90
    name            text NOT NULL,
    description     text NOT NULL,
    kind            achievement_kind NOT NULL,
    icon            text NOT NULL,                   -- nombre de asset / emoji
    xp_reward       int NOT NULL DEFAULT 0,
    criteria        jsonb NOT NULL                   -- {"metric":"streak_days","gte":7} evaluado por worker
);

CREATE TABLE user_achievements (
    user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id  uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
    unlocked_at     timestamptz NOT NULL DEFAULT now(),
    seen            boolean NOT NULL DEFAULT false,  -- para animación de desbloqueo en UI
    PRIMARY KEY (user_id, achievement_id)
);

-- Snapshot semanal de leaderboard por competencia (evita ranking en caliente;
-- Redis sorted-sets sirven el ranking en vivo, esto es el histórico auditable)
CREATE TABLE leaderboard_snapshots (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    competencia_id  uuid REFERENCES competencias(id) ON DELETE CASCADE, -- NULL = global
    period_start    date NOT NULL,
    period_end      date NOT NULL,
    entries         jsonb NOT NULL,                  -- [{"userId":...,"displayName":...,"score":...,"rank":1}]
    created_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (competencia_id, period_start)
);

-- ----------------------------------------------------------------------------
-- Microlearning: píldoras diarias
-- ----------------------------------------------------------------------------
CREATE TABLE daily_pills (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tema_id         uuid NOT NULL REFERENCES temas(id),
    scheduled_date  date NOT NULL,
    title           text NOT NULL,
    summary         text NOT NULL,                   -- explicación brevísima (<= 500 chars)
    question_ids    uuid[] NOT NULL,                 -- 3-5 preguntas rápidas
    UNIQUE (tema_id, scheduled_date)
);

CREATE TABLE pill_completions (
    user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pill_id         uuid NOT NULL REFERENCES daily_pills(id) ON DELETE CASCADE,
    score_pct       numeric(5,2),
    completed_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, pill_id)
);

-- ----------------------------------------------------------------------------
-- Comunidad: foros por competencia
-- ----------------------------------------------------------------------------
CREATE TABLE forum_threads (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    competencia_id  uuid NOT NULL REFERENCES competencias(id),
    question_id     uuid REFERENCES questions(id),   -- hilo anclado a una pregunta (dudas)
    author_id       uuid NOT NULL REFERENCES users(id),
    title           text NOT NULL,
    body            text NOT NULL,
    status          forum_post_status NOT NULL DEFAULT 'VISIBLE',
    is_pinned       boolean NOT NULL DEFAULT false,
    is_resolved     boolean NOT NULL DEFAULT false,
    reply_count     int NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX forum_threads_comp_idx ON forum_threads (competencia_id, created_at DESC);

CREATE TABLE forum_replies (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id       uuid NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,
    author_id       uuid NOT NULL REFERENCES users(id),
    body            text NOT NULL,
    status          forum_post_status NOT NULL DEFAULT 'VISIBLE',
    is_accepted     boolean NOT NULL DEFAULT false,  -- marcada como solución por el autor del hilo
    upvotes         int NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX forum_replies_thread_idx ON forum_replies (thread_id, created_at);

CREATE TABLE forum_votes (
    reply_id        uuid NOT NULL REFERENCES forum_replies(id) ON DELETE CASCADE,
    user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    value           smallint NOT NULL CHECK (value IN (-1, 1)),
    created_at      timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (reply_id, user_id)
);

-- ----------------------------------------------------------------------------
-- Analítica predictiva
-- ----------------------------------------------------------------------------
-- Features agregadas por usuario+convocatoria, recalculadas por job nocturno.
-- El servicio ML (FastAPI + scikit-learn) lee de aquí y escribe predictions.
CREATE TABLE user_features (
    user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    convocatoria_id uuid NOT NULL REFERENCES convocatorias(id) ON DELETE CASCADE,
    features        jsonb NOT NULL,                  -- vector nombrado: accuracy_by_comp, pace, streak, coverage...
    computed_at     timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, convocatoria_id)
);

CREATE TABLE predictions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    convocatoria_id uuid NOT NULL REFERENCES convocatorias(id),
    pass_probability numeric(5,4) NOT NULL,          -- 0.0000 - 1.0000
    confidence      numeric(5,4),
    weak_areas      jsonb NOT NULL DEFAULT '[]',     -- [{"competenciaId":...,"gap":0.23}]
    recommendations jsonb NOT NULL DEFAULT '[]',     -- acciones sugeridas por el motor
    model_version   text NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX predictions_user_idx ON predictions (user_id, convocatoria_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- API abierta para terceros
-- ----------------------------------------------------------------------------
CREATE TABLE api_clients (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id   uuid NOT NULL REFERENCES users(id),
    name            text NOT NULL,
    key_prefix      text NOT NULL UNIQUE,            -- visible: ml_live_abc123
    key_hash        text NOT NULL,                   -- hash del secreto completo
    scopes          text[] NOT NULL DEFAULT '{exams:read,attempts:write}',
    rate_limit_rpm  int NOT NULL DEFAULT 60,
    is_active       boolean NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now(),
    revoked_at      timestamptz
);

-- ----------------------------------------------------------------------------
-- Auditoría + protección de datos (Ley 1581/2012 Colombia, espíritu LGPD/GDPR)
-- ----------------------------------------------------------------------------
CREATE TABLE audit_log (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id        uuid,                            -- NULL = sistema
    action          text NOT NULL,                   -- user.anonymize, question.publish, ...
    entity_type     text NOT NULL,
    entity_id       text NOT NULL,
    metadata        jsonb NOT NULL DEFAULT '{}',
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_entity_idx ON audit_log (entity_type, entity_id);

-- Derecho al olvido: anonimiza PII conservando datos estadísticos agregados
-- (los intentos/respuestas quedan desvinculados de identidad real).
CREATE OR REPLACE FUNCTION anonymize_user(p_user_id uuid) RETURNS void AS $$
BEGIN
    UPDATE users SET
        email = NULL,
        password_hash = NULL,
        auth_provider_id = NULL,
        two_factor_enabled = false,
        status = 'ANONYMIZED',
        deleted_at = now()
    WHERE id = p_user_id;

    UPDATE profiles SET
        display_name = 'Usuario ' || left(p_user_id::text, 8),
        avatar_url = NULL,
        bio = NULL,
        target_entity = NULL,
        notification_prefs = '{}'
    WHERE user_id = p_user_id;

    INSERT INTO audit_log (actor_id, action, entity_type, entity_id)
    VALUES (NULL, 'user.anonymize', 'user', p_user_id::text);
END $$ LANGUAGE plpgsql;

COMMIT;
