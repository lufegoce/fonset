-- ============================================================================
-- MeritoLab — Migración 0001: Esquema inicial (núcleo académico + cuentas)
-- PostgreSQL 16. Ejecutar con: psql -f 0001_initial_schema.sql
-- Convenciones: snake_case, PK uuid v7-ready, timestamps con zona horaria,
-- soft-delete vía deleted_at, enums nativos para estados cerrados.
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";           -- emails case-insensitive
CREATE EXTENSION IF NOT EXISTS "pg_trgm";          -- búsqueda difusa de preguntas
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
CREATE TYPE user_role          AS ENUM ('STUDENT', 'EDITOR', 'MODERATOR', 'ADMIN');
CREATE TYPE user_status        AS ENUM ('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION', 'ANONYMIZED');
CREATE TYPE question_status    AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'RETIRED');
CREATE TYPE question_difficulty AS ENUM ('BASICA', 'MEDIA', 'ALTA');
CREATE TYPE exam_mode          AS ENUM ('PRACTICA', 'EXAMEN_REAL', 'MICROLEARNING', 'DIAGNOSTICO');
CREATE TYPE attempt_status     AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED', 'ABANDONED');
CREATE TYPE plan_interval      AS ENUM ('WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL');
CREATE TYPE subscription_status AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED', 'EXPIRED');
CREATE TYPE payment_status     AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'REFUNDED', 'CHARGED_BACK');
CREATE TYPE payment_provider   AS ENUM ('STRIPE', 'MERCADO_PAGO');

-- ----------------------------------------------------------------------------
-- Cuentas y perfiles
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email           citext,                          -- NULL tras anonimización
    email_hash      text NOT NULL,                   -- sha256(email) estable para dedupe post-anonimización
    password_hash   text,                            -- NULL si usa proveedor externo (Auth0/OAuth)
    auth_provider   text NOT NULL DEFAULT 'local',   -- local | auth0 | google
    auth_provider_id text,
    role            user_role NOT NULL DEFAULT 'STUDENT',
    status          user_status NOT NULL DEFAULT 'PENDING_VERIFICATION',
    two_factor_enabled boolean NOT NULL DEFAULT false,
    last_login_at   timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    deleted_at      timestamptz,
    CONSTRAINT users_email_unique UNIQUE (email)
);
CREATE UNIQUE INDEX users_email_hash_idx ON users (email_hash);

CREATE TABLE profiles (
    user_id         uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name    text NOT NULL,
    avatar_url      text,
    bio             text,
    target_entity   text,                            -- entidad a la que aspira (ej: DIAN, Fiscalía)
    target_exam_date date,
    locale          text NOT NULL DEFAULT 'es-CO',
    accessibility   jsonb NOT NULL DEFAULT '{}',     -- {highContrast, fontSize, screenReader, darkMode}
    notification_prefs jsonb NOT NULL DEFAULT '{"email": true, "push": true, "dailyPill": true}',
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Taxonomía: convocatorias > competencias > temas
-- ----------------------------------------------------------------------------
CREATE TABLE convocatorias (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            text NOT NULL UNIQUE,            -- ej: cnsc-territorial-2026
    name            text NOT NULL,
    entity          text NOT NULL,                   -- CNSC, entidad convocante
    exam_date       date,
    is_active       boolean NOT NULL DEFAULT true,
    metadata        jsonb NOT NULL DEFAULT '{}',
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE competencias (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    convocatoria_id uuid NOT NULL REFERENCES convocatorias(id) ON DELETE CASCADE,
    slug            text NOT NULL,
    name            text NOT NULL,                   -- ej: Funcionales, Comportamentales, Integridad
    weight_pct      numeric(5,2) NOT NULL DEFAULT 0, -- peso en la calificación real
    UNIQUE (convocatoria_id, slug)
);

CREATE TABLE temas (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    competencia_id  uuid NOT NULL REFERENCES competencias(id) ON DELETE CASCADE,
    name            text NOT NULL,
    legal_refs      text[],                          -- ej: {"Ley 1437 de 2011 art. 137"}
    UNIQUE (competencia_id, name)
);

-- ----------------------------------------------------------------------------
-- Banco de preguntas (versionado: nunca se edita una pregunta publicada,
-- se crea nueva versión para no invalidar intentos históricos)
-- ----------------------------------------------------------------------------
CREATE TABLE questions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tema_id         uuid NOT NULL REFERENCES temas(id),
    version         int  NOT NULL DEFAULT 1,
    parent_id       uuid REFERENCES questions(id),   -- versión anterior
    status          question_status NOT NULL DEFAULT 'DRAFT',
    difficulty      question_difficulty NOT NULL DEFAULT 'MEDIA',
    body            text NOT NULL,                   -- enunciado (markdown)
    context_text    text,                            -- caso/situación previa (juicio situacional)
    explanation     text NOT NULL,                   -- fundamento legal/lógico redactado
    legal_basis     jsonb NOT NULL DEFAULT '[]',     -- [{"norma":"Ley 1437/2011","articulo":"137","url":...}]
    ai_explanation_seed text,                        -- contexto extra para el tutor IA
    irt_a           numeric(6,4),                    -- discriminación (modelo IRT 2PL, recalculado nightly)
    irt_b           numeric(6,4),                    -- dificultad estimada
    times_answered  int NOT NULL DEFAULT 0,
    times_correct   int NOT NULL DEFAULT 0,
    created_by      uuid REFERENCES users(id),
    reviewed_by     uuid REFERENCES users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    deleted_at      timestamptz
);
CREATE INDEX questions_tema_status_idx ON questions (tema_id, status) WHERE deleted_at IS NULL;
CREATE INDEX questions_body_trgm_idx   ON questions USING gin (body gin_trgm_ops);

CREATE TABLE question_options (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id     uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    label           char(1) NOT NULL,                -- A, B, C, D
    body            text NOT NULL,
    is_correct      boolean NOT NULL DEFAULT false,
    rationale       text,                            -- por qué esta opción es (in)correcta
    UNIQUE (question_id, label)
);
-- Exactamente una correcta por pregunta
CREATE UNIQUE INDEX question_options_one_correct_idx
    ON question_options (question_id) WHERE is_correct;

-- ----------------------------------------------------------------------------
-- Exámenes / simulacros e intentos
-- ----------------------------------------------------------------------------
CREATE TABLE exams (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    convocatoria_id uuid NOT NULL REFERENCES convocatorias(id),
    slug            text NOT NULL UNIQUE,
    title           text NOT NULL,
    description     text,
    mode            exam_mode NOT NULL DEFAULT 'PRACTICA',
    duration_min    int,                             -- NULL = sin límite (solo práctica)
    question_count  int NOT NULL,
    is_premium      boolean NOT NULL DEFAULT true,   -- false = gratuito (funnel)
    is_published    boolean NOT NULL DEFAULT false,
    blueprint       jsonb NOT NULL DEFAULT '[]',     -- [{"competenciaId":..., "count":30, "difficultyMix":{...}}]
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Snapshot de preguntas por examen (fija el orden y la versión exacta)
CREATE TABLE exam_questions (
    exam_id         uuid NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_id     uuid NOT NULL REFERENCES questions(id),
    position        int  NOT NULL,
    PRIMARY KEY (exam_id, question_id),
    UNIQUE (exam_id, position)
);

CREATE TABLE attempts (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES users(id),
    exam_id         uuid NOT NULL REFERENCES exams(id),
    status          attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
    mode            exam_mode NOT NULL,              -- copiado del examen al iniciar
    started_at      timestamptz NOT NULL DEFAULT now(),
    deadline_at     timestamptz,                     -- started_at + duration (modo EXAMEN_REAL)
    submitted_at    timestamptz,
    score_raw       numeric(6,2),
    score_pct       numeric(5,2),
    per_competencia jsonb,                           -- {"funcionales": 72.5, ...} calculado al enviar
    device_info     jsonb NOT NULL DEFAULT '{}',     -- restricciones de navegación (modo real)
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX attempts_user_idx ON attempts (user_id, started_at DESC);
CREATE INDEX attempts_exam_idx ON attempts (exam_id) WHERE status = 'SUBMITTED';

CREATE TABLE answers (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id      uuid NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    question_id     uuid NOT NULL REFERENCES questions(id),
    option_id       uuid REFERENCES question_options(id),  -- NULL = sin responder
    is_correct      boolean,
    time_spent_ms   int,
    answered_at     timestamptz NOT NULL DEFAULT now(),
    ai_explanation_requested boolean NOT NULL DEFAULT false,
    UNIQUE (attempt_id, question_id)
);
CREATE INDEX answers_question_idx ON answers (question_id, is_correct);

-- Explicaciones IA cacheadas (pregunta+opción elegida → respuesta del tutor)
CREATE TABLE ai_explanations (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id     uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_id       uuid NOT NULL REFERENCES question_options(id) ON DELETE CASCADE,
    model           text NOT NULL,                   -- ej: llama-3-8b-ft-v3
    content         text NOT NULL,                   -- markdown con fundamento legal + ejemplo
    tokens_used     int,
    upvotes         int NOT NULL DEFAULT 0,
    downvotes       int NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (question_id, option_id, model)
);

-- ----------------------------------------------------------------------------
-- Suscripciones y pagos
-- ----------------------------------------------------------------------------
CREATE TABLE plans (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            text NOT NULL UNIQUE,            -- semanal | mensual | trimestral
    name            text NOT NULL,
    interval        plan_interval NOT NULL,
    price_cop       int NOT NULL,                    -- centavos COP
    price_usd_cents int,
    features        jsonb NOT NULL DEFAULT '[]',
    is_active       boolean NOT NULL DEFAULT true,
    provider_refs   jsonb NOT NULL DEFAULT '{}'      -- {stripe_price_id, mp_plan_id}
);

CREATE TABLE subscriptions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES users(id),
    plan_id         uuid NOT NULL REFERENCES plans(id),
    status          subscription_status NOT NULL DEFAULT 'TRIALING',
    provider        payment_provider NOT NULL,
    provider_sub_id text,                            -- id externo (Stripe sub / MP preapproval)
    current_period_start timestamptz NOT NULL,
    current_period_end   timestamptz NOT NULL,
    cancel_at_period_end boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX subscriptions_user_idx ON subscriptions (user_id, status);
CREATE UNIQUE INDEX subscriptions_provider_idx ON subscriptions (provider, provider_sub_id)
    WHERE provider_sub_id IS NOT NULL;

CREATE TABLE payments (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id uuid REFERENCES subscriptions(id),
    user_id         uuid NOT NULL REFERENCES users(id),
    provider        payment_provider NOT NULL,
    provider_payment_id text NOT NULL,
    status          payment_status NOT NULL DEFAULT 'PENDING',
    amount_cents    int NOT NULL,
    currency        char(3) NOT NULL DEFAULT 'COP',
    raw_webhook     jsonb,                           -- último evento recibido (auditoría)
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_payment_id)
);

-- Idempotencia de webhooks: cada evento externo se procesa exactamente una vez
CREATE TABLE webhook_events (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    provider        payment_provider NOT NULL,
    provider_event_id text NOT NULL,
    event_type      text NOT NULL,
    payload         jsonb NOT NULL,
    processed_at    timestamptz,
    error           text,
    received_at     timestamptz NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_event_id)
);

-- ----------------------------------------------------------------------------
-- Trigger genérico updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END $$ LANGUAGE plpgsql;

DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['users','questions','exams','subscriptions','payments']
    LOOP
        EXECUTE format(
          'CREATE TRIGGER %I_set_updated_at BEFORE UPDATE ON %I
           FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t);
    END LOOP;
END $$;

COMMIT;
