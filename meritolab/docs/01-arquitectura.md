# Arquitectura — MeritoLab

Plataforma de preparación para exámenes de Estado (CNSC/SIMO). Diseñada para
escalar automáticamente en picos de demanda (días previos a exámenes) con un
enfoque **serverless-first sobre AWS**, manteniendo contenedores para los
servicios con estado de conexión (GraphQL subscriptions, colas).

## Diagrama general

```mermaid
flowchart TB
    subgraph Clients["Clientes"]
        PWA["PWA Next.js 14<br/>(mobile-first, offline mode)"]
        THIRD["Terceros<br/>(API abierta REST)"]
    end

    subgraph Edge["Edge / CDN"]
        CF["CloudFront + WAF"]
        VERCEL["Vercel / Amplify SSR<br/>(Next.js App Router)"]
    end

    subgraph API["Capa API"]
        APIGW["API Gateway<br/>(REST: webhooks, API abierta)"]
        GQL["NestJS GraphQL<br/>ECS Fargate (autoscaling)<br/>+ WS subscriptions"]
    end

    subgraph Services["Servicios internos"]
        ML["FastAPI ML<br/>Lambda (predicción sklearn)"]
        LLM["Tutor IA<br/>Llama 3 fine-tuned<br/>(SageMaker endpoint / Bedrock)"]
        WORKER["Workers BullMQ<br/>(reportes, emails, logros,<br/>features nocturnas, leaderboards)"]
    end

    subgraph Data["Datos"]
        PG[("PostgreSQL 16<br/>Aurora Serverless v2")]
        REDIS[("Redis / ElastiCache<br/>caché, sesiones, sorted-sets<br/>de leaderboard, pub/sub")]
        ES[("OpenSearch<br/>búsqueda de preguntas")]
        S3[("S3<br/>assets, exports, paquetes offline")]
    end

    subgraph Ext["Externos"]
        AUTH["Auth0 (OIDC + 2FA)"]
        PAY["Stripe / Mercado Pago"]
        OBS["Sentry + Datadog + Logtail"]
    end

    PWA --> CF --> VERCEL
    PWA -- "GraphQL/WS" --> GQL
    THIRD --> APIGW --> GQL
    PAY -- "webhooks firmados" --> APIGW
    GQL --> PG & REDIS & ES
    GQL --> LLM
    GQL -- "encola jobs" --> REDIS
    WORKER --> REDIS & PG & ES
    WORKER --> ML
    ML --> PG
    PWA -.-> AUTH
    GQL -.-> AUTH
    GQL & WORKER & ML -.-> OBS
    WORKER --> S3
```

## Flujo crítico: responder pregunta con tutor IA

```mermaid
sequenceDiagram
    participant U as Usuario (PWA)
    participant G as GraphQL API
    participant R as Redis
    participant P as PostgreSQL
    participant L as LLM (Llama 3 FT)

    U->>G: mutation answerQuestion(attemptId, questionId, optionId)
    G->>P: valida intento activo + registra answer
    G->>R: GET ai_expl:{questionId}:{optionId}
    alt cache hit (≈85% tras warmup)
        R-->>G: explicación cacheada
        G-->>U: AnswerFeedback completo (<300ms)
    else cache miss
        G-->>U: AnswerFeedback (aiExplanation: null)
        U->>G: subscription aiExplanationStream
        G->>L: prompt(pregunta + opción + legal_basis + rationale)
        L-->>G: tokens (streaming)
        G-->>U: chunks vía WebSocket
        G->>P: INSERT ai_explanations
        G->>R: SET con TTL 30d
    end
    G->>R: XP + racha + evaluación de logros (job async)
```

## Decisiones de arquitectura (ADR resumido)

| # | Decisión | Alternativa descartada | Razón |
|---|----------|------------------------|-------|
| 1 | **Aurora Serverless v2** para PostgreSQL | RDS provisioned | Escala ACUs automáticamente en picos pre-examen (patrón de carga 10:1); pausa en valles |
| 2 | **ECS Fargate** para GraphQL (no Lambda) | AppSync / Lambda | Subscriptions WebSocket de larga vida + streaming LLM no encajan en Lambda; Fargate autoscaling por CPU/conexiones |
| 3 | **Lambda** para ML de predicción | Endpoint persistente | Inferencia sklearn es liviana (<100ms) y esporádica; costo ~0 en valles |
| 4 | Explicaciones IA **cacheadas por (pregunta, opción)** | Generación siempre en vivo | El espacio de entradas es finito (~4 opciones × N preguntas); tras warmup el 85%+ de feedback es instantáneo y el costo LLM cae un orden de magnitud |
| 5 | Leaderboards en **Redis sorted-sets** + snapshot semanal en PG | Ranking SQL en caliente | ZINCRBY O(log n) en cada respuesta; histórico auditable en PG |
| 6 | **Schema-first GraphQL** + REST solo para webhooks/API abierta | REST completo | El cliente móvil pide exactamente lo que pinta (crítico para 3G <2s); webhooks exigen REST |
| 7 | Preguntas **versionadas e inmutables** tras publicar | Edición in-place | Los intentos históricos y el modelo IRT no se invalidan |
| 8 | Offline: **paquete firmado de simulacro** (JSON cifrado en S3 + Service Worker) | Sync completo | Descarga previa al examen; respuestas se encolan en IndexedDB y se sincronizan al volver la conexión |

## Escalado en picos (días previos al examen)

- **Frontend**: estático + ISR en CDN, escala sin intervención.
- **GraphQL**: target-tracking autoscaling (CPU 60%, conexiones WS); mín 2 / máx 40 tareas Fargate.
- **Aurora**: 0.5 → 32 ACUs automático; read-replicas para estadísticas/leaderboards.
- **LLM**: cache Redis absorbe el 85%+; SageMaker autoscaling 1→6 instancias g5, o failover a Bedrock (pay-per-token) si se satura.
- **Warmup programado**: EventBridge sube mínimos 48h antes de cada `convocatoria.exam_date`.

## Cumplimiento de datos (Ley 1581/2012 / espíritu LGPD)

- PII mínima: email + display_name; todo lo demás es opcional.
- `anonymize_user()` (migración 0002): derecho al olvido conservando agregados estadísticos des-identificados.
- Los datos de entrenamiento del modelo predictivo usan `user_features` sin PII (solo UUID).
- Audit log inmutable de accesos administrativos.
- Cifrado: TLS 1.3 en tránsito, AES-256 at-rest (RDS/S3), secretos en AWS Secrets Manager.
