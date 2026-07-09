# Presupuesto de infraestructura — AWS (us-east-1)

Escenario dimensionado: **10.000 usuarios concurrentes** en pico (días previos a
examen), ~120.000 usuarios activos mensuales, ~40 req/s sostenidas en pico sobre
la API (el frontend estático lo absorbe el CDN).

Precios de lista AWS (jul-2026, aproximados, USD/mes). La gracia del diseño
serverless es que el costo de valle es ~35% del de pico.

## Mes pico (convocatoria activa)

| Componente | Dimensión | Costo/mes |
|---|---|---:|
| ECS Fargate (GraphQL API) | 8-40 tareas 1vCPU/2GB, promedio 14 | $720 |
| Aurora Serverless v2 (PostgreSQL) | promedio 8 ACUs + 500GB storage + I/O | $1.150 |
| ElastiCache Redis | 2× cache.r7g.large (replica) | $420 |
| OpenSearch | 2× r7g.medium.search + 100GB | $350 |
| Tutor IA — SageMaker Llama 3 8B | 1× g5.2xlarge base + autoscaling a 3 en pico (cache absorbe 85%) | $1.500 |
| Lambda (ML predicción + jobs ligeros) | 5M invocaciones, 512MB | $45 |
| CloudFront + WAF | 3TB salida + 20M req | $310 |
| Vercel Pro (SSR Next.js) | equipo 4 seats + uso | $150 |
| S3 + backups | 1TB + versioning | $40 |
| SQS/EventBridge/Secrets/KMS | — | $60 |
| NAT Gateway + VPC | 2 AZ | $90 |
| **Subtotal AWS/Vercel** | | **≈ $4.835** |

## Servicios SaaS

| Servicio | Plan | Costo/mes |
|---|---|---:|
| Auth0 | B2C Essentials ~120k MAU | $700 |
| Sentry | Team | $80 |
| Datadog | 10 hosts + APM | $500 |
| Logtail (Better Stack) | 100GB | $120 |
| Stripe / Mercado Pago | variable (2.9-3.5% + fijo por transacción) | costo de venta, no infra |
| **Subtotal SaaS** | | **≈ $1.400** |

## Resumen

| Escenario | Total/mes |
|---|---:|
| **Pico (mes de examen)** | **≈ $6.200 USD** |
| **Valle (sin convocatoria cercana)** — Aurora baja a 1-2 ACUs, Fargate a 2 tareas, SageMaker a 0 (failover a Bedrock pay-per-token), Redis a 1 nodo | **≈ $2.300 USD** |
| Promedio anual estimado (3 picos/año) | ≈ $3.300 USD/mes |

## Palancas de optimización

1. **Cache de explicaciones IA**: es la palanca #1. Con 85% hit-rate, el costo LLM
   por usuario activo cae de ~$0.08 a ~$0.01/mes. Sembrar cache pre-generando
   explicaciones de las 4 opciones de las preguntas más usadas (job nocturno).
2. **Bedrock en lugar de SageMaker** mientras el volumen sea bajo (<1M explicaciones/mes):
   pay-per-token elimina el costo base de $1.500 y solo se migra a endpoint
   dedicado cuando el break-even lo justifique.
3. **Savings Plans** (1 año, no upfront) sobre Fargate/ElastiCache: −25% adicional
   una vez estabilizada la línea base.
4. **Auth0 → NextAuth self-hosted** si el costo de Auth0 supera $1k/mes al crecer
   MAU: el modelo de datos ya soporta `auth_provider = 'local'`.

## Equivalente GCP (referencia)

Cloud Run (API) + AlloyDB + Memorystore + Vertex AI endpoint g2 + Cloud CDN ≈
$5.800 pico / $2.100 valle. Paridad práctica; la elección la definen créditos de
startup disponibles (AWS Activate / Google for Startups: ambos cubren el primer año).
