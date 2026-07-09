# MeritoLab

Plataforma de preparación para exámenes de Estado (CNSC/SIMO) con simulacros
interactivos, **tutor de IA con fundamento legal en tiempo real**, análisis
predictivo de probabilidad de aprobación, gamificación, comunidad y modo
"Examen Real".

> Nombre de trabajo. Buscar/reemplazar `meritolab` para renombrar.

## Documentación

| Doc | Contenido |
|---|---|
| [docs/01-arquitectura.md](docs/01-arquitectura.md) | Diagramas Mermaid, ADRs, escalado serverless, cumplimiento de datos |
| [docs/02-modelo-datos.md](docs/02-modelo-datos.md) | ERD y decisiones del modelo |
| [docs/03-plan-implementacion.md](docs/03-plan-implementacion.md) | MVP en 4 semanas, versión completa en 12 |
| [docs/04-presupuesto-infraestructura.md](docs/04-presupuesto-infraestructura.md) | Costos AWS para 10k concurrentes |
| [docs/05-seo-okrs.md](docs/05-seo-okrs.md) | Estrategia SEO y OKRs |

## Estructura del monorepo

```
meritolab/
├── apps/
│   ├── web/                # Next.js 14 (App Router) + Tailwind + Framer Motion — PWA mobile-first
│   │   ├── app/            # rutas (landing pública indexable, simulacros, examen real)
│   │   ├── components/     # QuestionCard: pregunta interactiva con tutor IA en streaming
│   │   └── lib/            # Apollo (HTTP + WS), hooks de intentos
│   └── api/                # NestJS — GraphQL schema-first + REST (webhooks, API abierta)
│       └── src/
│           ├── graphql/schema.graphql   # ★ fuente de verdad de la API
│           ├── modules/    # attempts, exams, ai-tutor, payments, analytics
│           └── common/     # guard JWT (Auth0), acceso a datos (Kysely)
├── packages/
│   └── shared/             # tipos y constantes web ⇄ api
├── services/
│   └── ml/                 # FastAPI + scikit-learn — predicción de aprobación
├── database/
│   ├── migrations/         # ★ DDL PostgreSQL (0001 núcleo, 0002 gamificación/comunidad)
│   └── seeds/              # datos demo (incluye la pregunta CPACA de ejemplo)
├── infrastructure/
│   └── terraform/          # AWS: Aurora Serverless v2, ECS Fargate, ElastiCache, Lambda
└── .github/workflows/ci.yml  # lint + tests + migraciones en PG efímero + Lighthouse + deploy
```

## Desarrollo local

Requisitos: Node 20+, pnpm 9, Python 3.12, Docker.

```bash
# 1. Dependencias
pnpm install

# 2. Infraestructura local (PostgreSQL, Redis, Elasticsearch, servicio ML)
docker compose up -d

# 3. Variables de entorno
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local

# 4. Migraciones + seed (incluye pregunta de ejemplo y planes)
export DATABASE_URL=postgres://meritolab:meritolab@localhost:5432/meritolab
pnpm db:migrate && pnpm db:seed

# 5. Levantar todo (web :3000, api :4000, GraphQL playground en /graphql)
pnpm dev
```

Servicio ML por separado:

```bash
cd services/ml
pip install -e '.[dev]'
uvicorn app.main:app --reload   # docs interactivas en :8000/docs
pytest
```

## Tests

```bash
pnpm test                    # Jest en web/api/shared (via turbo)
cd services/ml && pytest     # servicio ML
```

CI ejecuta además las migraciones contra un PostgreSQL efímero (valida el DDL en
cada PR) y un presupuesto Lighthouse que falla si LCP > 2.5s.

## Despliegue

1. **Staging**: automático en cada merge a `main` (GitHub Actions → ECR → ECS
   Fargate, migraciones vía task one-off). Ver `.github/workflows/ci.yml`.
2. **Producción**: mismo pipeline con aprobación manual (GitHub environment
   `production` con required reviewers), blue/green vía CodeDeploy.
3. **Infra**: `cd infrastructure/terraform && terraform apply -var environment=staging`.
   Autenticación CI→AWS por OIDC (sin llaves estáticas).
4. **Frontend**: Vercel conectado al monorepo (root: `apps/web`), previews por PR.

Nota: el workflow vive en `meritolab/.github/workflows/` porque este directorio
comparte repositorio con otro proyecto; al extraerlo a su propio repo, mover a
`.github/workflows/` en la raíz.

## Principios no negociables

- **La IA nunca inventa normas**: el prompt del tutor siempre incluye la base
  legal y el rationale editorial curados (ver `ai-tutor.service.ts`).
- **Preguntas inmutables** tras publicarse: se versiona, no se edita.
- **Webhooks idempotentes**: firma verificada + `UNIQUE(provider, event_id)`.
- **Sin PII en analítica ni ML**: `anonymize_user()` implementa el derecho de
  supresión (Ley 1581/2012) conservando agregados.
- **Mobile-first, <2s en 3G**: presupuesto Lighthouse en CI.
