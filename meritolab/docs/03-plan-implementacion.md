# Plan de implementación por fases

Equipo asumido: 1 tech lead, 2 full-stack, 1 ML engineer (50%), 1 diseñador (50%),
1 experto en contenido CNSC (redacción/curaduría de preguntas, crítico desde la semana 1).

## Fase 1 — MVP (semanas 1-4)

**Objetivo:** un usuario puede registrarse, pagar, rendir simulacros con tutor IA
y ver sus estadísticas básicas. Todo lo demás espera.

| Semana | Entregables |
|--------|-------------|
| 1 | Monorepo + CI/CD + entornos (dev/staging). Migraciones 0001. Auth (Auth0 + guard GraphQL). Panel admin mínimo: CRUD de preguntas con flujo DRAFT→IN_REVIEW→PUBLISHED. **Contenido: arranque de banco de 500 preguntas.** |
| 2 | Motor de intentos: `startAttempt` / `answerQuestion` / `submitAttempt` con corrección inmediata y explicación estática (`explanation` + `legal_basis`). UI de simulacro mobile-first (QuestionCard). |
| 3 | Tutor IA v1: prompt sobre Llama 3 8B **sin fine-tuning todavía** (RAG sobre `legal_basis` + `rationale`), cache Redis+PG, streaming por subscription. Suscripciones: checkout Stripe + Mercado Pago, webhooks idempotentes, gate premium. |
| 4 | Estadísticas básicas (precisión por competencia, tendencia). PWA + modo oscuro. Hardening: rate limiting, Sentry, pruebas E2E del flujo pagar→rendir→ver stats. **Lanzamiento beta cerrada (100 usuarios).** |

**Criterio de salida MVP:** funnel completo registro→pago→simulacro→explicación IA
con p95 < 2s en 3G simulado; 500+ preguntas publicadas de una convocatoria real.

## Fase 2 — Diferenciación (semanas 5-8)

| Semana | Entregables |
|--------|-------------|
| 5 | Gamificación: XP, rachas, logros (worker BullMQ), leaderboards Redis por competencia. Migración 0002. |
| 6 | Modo Examen Real: temporizador server-side (`deadline_at`), bloqueo de navegación (fullscreen + visibilitychange), entorno visual réplica SIMO, feedback diferido. |
| 7 | Microlearning: píldoras diarias + notificaciones push. Modo offline (paquete de simulacro descargable, cola de sync en IndexedDB). |
| 8 | Análisis predictivo v1: job nocturno de `user_features`, modelo gradient boosting entrenado con cohortes beta, endpoint `/predict`, UI de probabilidad + áreas débiles. |

## Fase 3 — Comunidad y escala (semanas 9-12)

| Semana | Entregables |
|--------|-------------|
| 9 | Foros por competencia: hilos anclados a preguntas, respuestas aceptadas, votos, `community_score`. Moderación básica + reportes. |
| 10 | Fine-tuning del tutor (Llama 3 con dataset de explicaciones editoriales + feedback 👍/👎 acumulado). Accesibilidad AA: alto contraste, lectores de pantalla, auditoría axe. |
| 11 | API abierta v1: REST + API keys con scopes y rate limit, docs OpenAPI públicas, sandbox. Panel admin completo: métricas de negocio, gestión de usuarios, importación masiva de preguntas (CSV). |
| 12 | Pruebas de carga (k6: 10k concurrentes), warmup automático pre-examen, runbooks, SEO técnico (páginas públicas por convocatoria). **Lanzamiento general.** |

## Riesgos principales y mitigación

| Riesgo | Mitigación |
|---|---|
| Calidad/actualidad del banco de preguntas (el foso real del negocio) | Experto en contenido desde la semana 1; flujo editorial con revisión obligatoria; hilos de foro anclados a preguntas como canal de detección de errores |
| Alucinaciones del tutor IA en fundamentos legales | El LLM recibe siempre `legal_basis` + `rationale` curados como contexto (no inventa normas); feedback 👍/👎; muestreo editorial semanal de explicaciones |
| Pico de carga el día del examen | Warmup programado, pruebas k6 en semana 12, cache agresivo, degradación elegante (tutor IA en cola si se satura) |
| Dependencia de aprobación de pasarelas en Colombia | Iniciar homologación Mercado Pago en semana 1 (el trámite tarda) |
