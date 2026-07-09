# Guía de contribución — MeritoLab

## Flujo de trabajo

1. Rama desde `main`: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
2. Commits con [Conventional Commits](https://www.conventionalcommits.org/es/):
   `feat(attempts): feedback diferido en modo examen real`.
3. PR pequeño (< 400 líneas de diff cuando sea posible), descripción con el *porqué*.
4. CI verde obligatorio: lint, build, tests, migraciones y presupuesto Lighthouse.
5. 1 aprobación mínima; 2 si toca `payments/`, `attempts/` o migraciones.

## Estándares de código

- **TypeScript estricto** en web/api/shared; **ruff + type hints** en Python.
- GraphQL **schema-first**: cualquier cambio de API empieza editando
  `apps/api/src/graphql/schema.graphql`; los tipos compartidos se regeneran con codegen.
- Nada de lógica de negocio en resolvers: van a servicios inyectables (testeables sin GraphQL).
- Trabajo pesado o con reintentos → job BullMQ, nunca en el request path.
- REST solo para webhooks y API abierta; documentado en OpenAPI.

## Migraciones de base de datos

- Numeradas y **solo aditivas hacia adelante** (`000N_descripcion.sql`); jamás editar
  una migración ya aplicada en staging/producción.
- Toda migración corre en CI contra PostgreSQL efímero: si el DDL no aplica, el PR no pasa.
- Preguntas publicadas son inmutables: cambios de contenido = nueva versión con `parent_id`.

## Tests

| Capa | Herramienta | Mínimo |
|---|---|---|
| api (attempts, payments) | Jest + Testcontainers | 85% en módulos críticos |
| web | Jest + Testing Library | flujos de respuesta y timer |
| ml | pytest | contrato de features + endpoints |
| E2E | Playwright (`apps/web/e2e`) | funnel pagar→rendir→explicación |

## Contenido y datos sensibles

- Las preguntas y explicaciones pasan por flujo editorial (`DRAFT → IN_REVIEW → PUBLISHED`);
  ningún contenido llega a usuarios sin revisión de un editor.
- Prohibido loggear PII (email, nombres) — usar el `userId`. Los dumps para ML
  salen de `user_features`, nunca de tablas con PII.
- Secretos solo en AWS Secrets Manager / variables de entorno; nunca en el repo
  (hay secret scanning activo).

## Accesibilidad y rendimiento

- Componentes nuevos con roles ARIA correctos (ver `QuestionCard.tsx` como referencia)
  y navegables por teclado; `prefers-reduced-motion` respetado en animaciones.
- Presupuesto: LCP < 2.5s en 3G simulado (Lighthouse CI lo hace cumplir).
