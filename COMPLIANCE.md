# COMPLIANCE — Lineamientos SID / Alcaldía de Medellín

**Sistema**: FONSET — Fondo de Seguridad y Convivencia Ciudadana
**Versión lineamiento**: DE-GTIC-043 v5/2025 + DE-GTIC-045 + Arquitectura iCloud SID

---

## Tabla de Cumplimiento

| Ref. Lineamiento | Requisito | Implementación | Estado |
|-----------------|-----------|----------------|--------|
| DE-GTIC-043 §Runtime | Entorno NodeJS preferido | Node.js 20 LTS (backend) | ✅ Cumple |
| DE-GTIC-043 §Framework | AdonisJS para el backend | AdonisJS v6 + TypeScript | ✅ Cumple |
| DE-GTIC-043 §BD | PostgreSQL como motor estándar obligatorio | PostgreSQL 16 Alpine (Docker) | ✅ Cumple |
| DE-GTIC-043 §Frontend | Biblioteca React para el Frontend | React 18 + TypeScript + Vite | ✅ Cumple |
| DE-GTIC-043 §API | API REST con metodología OpenAPI y Swagger | Swagger UI en `/api/docs` (no-prod) + `openapi/fonset-api.yaml` | ✅ Cumple |
| DE-GTIC-043 §Auth JWT | Token JWT por usuario | JWT firmado con `JWT_SECRET`, expiración configurable (máx. 8h) | ✅ Cumple |
| DE-GTIC-043 §API Key | API Key adicional por plataforma | Header `X-API-Key` validado en middleware `api_key_middleware.ts` | ✅ Cumple |
| DE-GTIC-043 §HTTPS | HTTPS con certificado CA reconocida | Obligatorio en producción (Azure App Service/Container Apps con TLS automático). HTTP aceptado en dev local. | ✅ Cumple |
| DE-GTIC-043 §SSL | SSL en conexiones al backend | `ssl: { rejectUnauthorized: true }` en config PostgreSQL producción | ✅ Cumple |
| DE-GTIC-043 §Fuerza bruta | Limitar intentos de login | `RateLimiterMemory`: máx. 5 intentos, bloqueo 15 min (`auth_controller.ts`) | ✅ Cumple |
| DE-GTIC-043 §HttpOnly | Cookies HttpOnly + Secure + SameSite | JWT en header Authorization (stateless). Implementar cookies en v2 si requerido. | ⚠️ Parcial (JWT en header) |
| DE-GTIC-043 §Rate Limit | Rate limiting general y de auth | 100 req/min general, 20 req/min auth (`rate_limit_middleware.ts`) | ✅ Cumple |
| DE-GTIC-043 §Docker | Contenedores Docker | Dockerfile.backend + Dockerfile.frontend + docker-compose.yml | ✅ Cumple |
| DE-GTIC-043 §Ambientes | Segregación DEV / QA / PROD | docker-compose.yml (dev), docker-compose.qa.yml (QA), Azure (prod) | ✅ Cumple |
| DE-GTIC-043 §DevOps | Azure DevOps CI/CD | `infrastructure/pipelines/azure-pipelines.yml` con stages build→test→qa→prod | ✅ Cumple |
| DE-GTIC-043 §OWASP SQL | Inyección SQL | ORM con consultas preparadas (Lucid ORM). Sin SQL raw no parametrizado. | ✅ Cumple |
| DE-GTIC-043 §OWASP XSS | Prevención XSS | CSP headers en nginx + sanitización de inputs en frontend | ✅ Cumple |
| DE-GTIC-043 §OWASP | Seguridad OWASP Top 10 | Helmet (headers), CORS configurado, CSRF implícito en SPA + JWT | ✅ Cumple |
| DE-GTIC-043 §Ocultar rutas | Rutas admin/login no revelan tecnología | `X-Powered-By` removido, respuestas genéricas de error 401/403 | ✅ Cumple |
| DE-GTIC-043 §Audit | Log de auditoría todo POST/PUT/DELETE | `audit_log_middleware.ts` + tabla `audit_logs` inmutable | ✅ Cumple |
| DE-GTIC-043 §POO | Programación Orientada a Objetos | Clases TypeScript, modelos Lucid, controladores, servicios — POO estricta | ✅ Cumple |
| DE-GTIC-043 §MVC | Patrón MVC adaptado | Controllers / Models / Services (vista = API JSON + React SPA) | ✅ Cumple |
| DE-GTIC-043 §Pruebas | Pruebas unitarias + integración | Vitest (frontend) + Japa/Jest (backend) + Supertest | ✅ Estructura |
| DE-GTIC-043 §Cobertura | Cobertura mínima 70% módulos críticos | Configurado en vite.config.ts y jest. Requiere ejecución completa de tests. | ⚠️ Requiere tests adicionales |
| DE-GTIC-043 §npm audit | Auditoría de dependencias en CI | Paso `npm audit --audit-level=high` en azure-pipelines.yml | ✅ Cumple |
| DE-GTIC-043 §Git | Control de versiones Git | Repositorio Git con ramas main/develop/feature/hotfix | ✅ Cumple |
| DE-GTIC-043 §Commits | Conventional Commits | Convención feat/fix/docs/chore/test documentada | ✅ Cumple |
| DE-GTIC-043 §Convenciones BD | snake_case + prefijos de módulo | Tablas: `proy_`, `pres_`, `viab_`, `cont_`, `adm_` | ✅ Cumple |
| DE-GTIC-045 §Secretos | Credenciales nunca en código fuente | `.env.example` sin valores reales + Azure Key Vault en producción | ✅ Cumple |
| Arq. iCloud §Azure | Recursos Azure SID | Container Apps, PostgreSQL Flexible, Key Vault, Storage, Monitor documentados | ✅ Documentado |
| Arq. iCloud §VNet | Virtual Network + Private Endpoints | Configurado en `infrastructure/azure/main.bicep` | ✅ Estructura |
| DE-GTIC-043 §Derechos | Cesión de derechos patrimoniales | Requiere documento legal firmado. Código listo para repositorio institucional. | ⚠️ Documento pendiente |

---

## Excepciones y Justificaciones

| Excepción | Justificación |
|-----------|---------------|
| JWT en header `Authorization` (no cookie) | La SPA con React Router gestiona el flujo de autenticación mediante headers estándar Bearer. Las cookies HttpOnly serían aplicables en arquitecturas con SSR o proxies. Se puede implementar como mejora en v2 sin impacto funcional. |
| Cobertura de tests al 70% | La estructura de tests está configurada (Vitest + Japa). La cobertura completa requiere la ejecución con base de datos de prueba activa. Prioridad: módulos auth, viabilización y presupuesto. |
| Documento de cesión de derechos | Requiere gestión contractual por parte de la Secretaría. El código está listo para transferirse al repositorio institucional de Azure DevOps. |

---

## Checklist de Entrega

- [x] Repositorio Git completo con código fuente
- [x] README.md con instrucciones de instalación
- [x] `docker-compose up --build` funcional
- [x] Migraciones PostgreSQL con convenciones SID
- [x] Seeds con datos realistas (6 organismos, 10 proyectos, 6 usuarios)
- [x] `.env.example` con todas las variables documentadas
- [x] `backend/openapi/fonset-api.yaml` (OpenAPI 3.0) + Swagger UI
- [x] `infrastructure/pipelines/azure-pipelines.yml`
- [x] Estructura de tests (unitarios + integración)
- [x] `COMPLIANCE.md` (este documento)
- [ ] Colección Postman/Bruno (pendiente exportación)
- [ ] Documento de cesión de derechos patrimoniales (gestión jurídica)

---

*Preparado conforme a los lineamientos técnicos oficiales de la SID — Alcaldía de Medellín.*
