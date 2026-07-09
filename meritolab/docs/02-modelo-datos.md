# Modelo de datos — MeritoLab

DDL completo en [`database/migrations/`](../database/migrations/). Este documento
resume las entidades y sus relaciones.

## Diagrama entidad-relación

```mermaid
erDiagram
    USERS ||--|| PROFILES : tiene
    USERS ||--|| USER_STATS : acumula
    USERS ||--o{ ATTEMPTS : realiza
    USERS ||--o{ SUBSCRIPTIONS : contrata
    USERS ||--o{ USER_ACHIEVEMENTS : desbloquea
    USERS ||--o{ FORUM_THREADS : publica
    USERS ||--o{ PREDICTIONS : recibe

    CONVOCATORIAS ||--o{ COMPETENCIAS : agrupa
    COMPETENCIAS ||--o{ TEMAS : contiene
    TEMAS ||--o{ QUESTIONS : clasifica
    QUESTIONS ||--o{ QUESTION_OPTIONS : ofrece
    QUESTIONS ||--o{ AI_EXPLANATIONS : "explica (por opción)"
    QUESTIONS ||--o| QUESTIONS : "versión de"

    CONVOCATORIAS ||--o{ EXAMS : define
    EXAMS ||--o{ EXAM_QUESTIONS : "snapshot ordenado"
    EXAM_QUESTIONS }o--|| QUESTIONS : referencia
    EXAMS ||--o{ ATTEMPTS : "se intenta"
    ATTEMPTS ||--o{ ANSWERS : registra
    ANSWERS }o--|| QUESTIONS : responde
    ANSWERS }o--o| QUESTION_OPTIONS : selecciona

    PLANS ||--o{ SUBSCRIPTIONS : instancia
    SUBSCRIPTIONS ||--o{ PAYMENTS : genera
    PAYMENTS }o--|| USERS : paga

    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : otorga
    COMPETENCIAS ||--o{ LEADERBOARD_SNAPSHOTS : rankea
    COMPETENCIAS ||--o{ FORUM_THREADS : organiza
    FORUM_THREADS ||--o{ FORUM_REPLIES : recibe
    FORUM_REPLIES ||--o{ FORUM_VOTES : votada

    TEMAS ||--o{ DAILY_PILLS : programa
    DAILY_PILLS ||--o{ PILL_COMPLETIONS : completada
    USERS ||--o{ PILL_COMPLETIONS : completa

    USERS ||--o{ USER_FEATURES : "features ML"
    USERS ||--o{ API_CLIENTS : administra
```

## Decisiones clave del modelo

**Preguntas versionadas e inmutables.** Una pregunta `PUBLISHED` nunca se edita:
se crea una fila nueva con `parent_id` apuntando a la anterior y la vieja pasa a
`RETIRED`. Así los intentos históricos, las estadísticas IRT (`irt_a`, `irt_b`)
y las explicaciones IA cacheadas siguen siendo válidas.

**`exam_questions` como snapshot.** Un examen fija el conjunto y orden exacto de
preguntas al publicarse. Dos usuarios que rinden el mismo simulacro comparan
resultados sobre contenido idéntico (requisito para leaderboards justos).

**Explicaciones IA por (pregunta, opción, modelo).** El tutor no explica "la
respuesta correcta" sino *la opción que el usuario eligió*: por qué es correcta
o por qué es un distractor, con el artículo legal (`legal_basis` JSONB) y un
ejemplo práctico. Al ser un espacio finito, se cachea en tabla + Redis.

**Gamificación desacoplada.** `user_stats` es una proyección denormalizada que
actualiza un worker (BullMQ) al procesar eventos de respuesta — nunca en la
transacción del intento. Los logros se definen como `criteria` JSONB declarativo
evaluado por el worker, de modo que crear un logro nuevo no requiere deploy.

**Predicción separada de features.** `user_features` (job nocturno) es la única
entrada del modelo scikit-learn; `predictions` guarda cada inferencia con
`model_version` para poder auditar y comparar modelos. Sin PII en ninguna de las dos.

**Pagos idempotentes.** `webhook_events (provider, provider_event_id) UNIQUE`
garantiza que un webhook re-entregado por Stripe/Mercado Pago no duplique
activaciones de suscripción.

**Protección de datos.** `anonymize_user()` implementa el derecho de supresión:
borra email, hash de contraseña y PII del perfil, conserva intentos/respuestas
des-identificados para las estadísticas agregadas y el entrenamiento del modelo.
`email_hash` permite impedir re-registro fraudulento de cuentas eliminadas sin
guardar el email.

## Índices de rendimiento previstos

| Consulta caliente | Índice |
|---|---|
| Preguntas publicadas por tema | `questions_tema_status_idx` (parcial, sin borradas) |
| Historial de intentos del usuario | `attempts_user_idx (user_id, started_at DESC)` |
| Estadística de dificultad por pregunta | `answers_question_idx (question_id, is_correct)` |
| Búsqueda difusa editorial | `questions_body_trgm_idx` (GIN + pg_trgm; la búsqueda de usuario final va por OpenSearch) |
| Foros por competencia | `forum_threads_comp_idx (competencia_id, created_at DESC)` |
