# FONSET — Sistema de Gestión del Fondo de Seguridad y Convivencia Ciudadana

**Alcaldía de Medellín — Secretaría de Seguridad y Convivencia Ciudadana**

Sistema web para la gestión integral del FONSET (Fondo de Seguridad y Convivencia Ciudadana),
alineado con los lineamientos técnicos DE-GTIC-043 y DE-GTIC-045 de la Secretaría de Innovación
Digital (SID) de la Alcaldía de Medellín.

---

## Stack Tecnológico

| Capa | Tecnología | Justificación |
|------|-----------|---------------|
| **Backend** | Node.js + AdonisJS v6 + TypeScript | Lineamiento SID DE-GTIC-043: "entorno NodeJS preferido con AdonisJS" |
| **ORM** | Lucid ORM (nativo AdonisJS) | Integración nativa, consultas preparadas (anti SQL-injection) |
| **Base de Datos** | PostgreSQL 16 | **Estándar obligatorio** DE-GTIC-043: único motor sin justificación adicional |
| **Frontend** | React 18 + TypeScript + Vite | DE-GTIC-043: "biblioteca React para el Frontend" |
| **Estilos** | Tailwind CSS v3 | Sin librerías de componentes externas de terceros |
| **Estado** | Zustand + TanStack Query | Estado global liviano + server state con caché |
| **API** | REST + OpenAPI 3.0 + Swagger | **Obligatorio** DE-GTIC-043: "estándar de API REST con OpenAPI y Swagger" |
| **Auth** | JWT + bcrypt (≥12 rounds) + API Key | DE-GTIC-043: JWT + validación por API Key por plataforma |
| **Contenedores** | Docker + Docker Compose | DE-GTIC-043: ejecución en contenedores Docker obligatoria |
| **CI/CD** | Azure DevOps Pipelines | DE-GTIC-043: integración con Azure DevOps |
| **Nube** | Microsoft Azure | Arquitectura iCloud SID |

---

## Módulos

1. **Dashboard** — Métricas en tiempo real (polling 30s), semáforos de ejecución, gráfico de estados
2. **Gestión Presupuestal** — Distribución de techos, importación SAP, semáforos por organismo
3. **Gestión de Proyectos** — Bandeja multi-filtro, wizard de 5 pasos con radicación formal
4. **Viabilización** — Conceptos técnico y financiero, registro de comité FONSET
5. **Seguimiento Contractual** — Vinculación SECOP, actas de entrega, % ejecución por ítem
6. **Reportes** — Rendición de cuentas, exportación Excel y PDF
7. **Administración** — Parámetros, usuarios, organismos, log de auditoría inmutable

---

## Instalación y Ejecución

### Prerrequisitos
- Docker Desktop instalado y en ejecución
- Git

### Inicio rápido (desarrollo)

```bash
# 1. Clonar el repositorio
git clone <url-repositorio>
cd fonset

# 2. Copiar variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Levantar todos los servicios
docker-compose up --build

# La aplicación estará disponible en:
# Frontend: http://localhost:5173
# Backend:  http://localhost:3333
# API Docs: http://localhost:3333/api/docs
```

### Primer inicio (con datos de prueba)

```bash
# Ejecutar migraciones y seeds (dentro del contenedor)
docker-compose exec backend node ace migration:run
docker-compose exec backend node ace db:seed
```

### Credenciales de prueba

| Rol | Email | Contraseña |
|-----|-------|-----------|
| ADMIN | admin@fonset.medellin.gov.co | Fonset2026* |
| RADICADOR | radicador.policia@fonset.medellin.gov.co | Fonset2026* |
| VIABILIZADOR_TECNICO | viabilizador.tecnico@fonset.medellin.gov.co | Fonset2026* |
| VIABILIZADOR_FINANCIERO | viabilizador.financiero@fonset.medellin.gov.co | Fonset2026* |
| SUPERVISOR_CONTRACTUAL | supervisor@fonset.medellin.gov.co | Fonset2026* |
| DIRECTIVO | directivo@fonset.medellin.gov.co | Fonset2026* |

---

## Tests

```bash
# Backend
cd backend
npm install
npm run test
npm run test:coverage  # Cobertura mínima 70% en módulos críticos

# Frontend
cd frontend
npm install
npm run test
npm run test:coverage
```

---

## Estructura del Proyecto

```
fonset/
├── frontend/           # React 18 + TypeScript + Vite
├── backend/            # Node.js + AdonisJS v6 + TypeScript
├── infrastructure/
│   ├── docker/         # Dockerfiles + nginx.conf
│   ├── azure/          # IaC Bicep para Azure
│   └── pipelines/      # azure-pipelines.yml (CI/CD)
├── docker-compose.yml      # Ambiente de desarrollo
├── docker-compose.qa.yml   # Ambiente de QA
└── COMPLIANCE.md           # Tabla de cumplimiento SID
```

---

## Variables de Entorno

Ver [backend/.env.example](backend/.env.example) y [frontend/.env.example](frontend/.env.example).

### Secretos en producción

Todas las variables sensibles se gestionan vía **Azure Key Vault** (conforme Arquitectura iCloud SID).
En desarrollo se usan archivos `.env` (nunca commiteados al repositorio).

---

## Seguridad

- **Autenticación**: JWT (máx. 8h) + API Key por plataforma (header `X-API-Key`)
- **Fuerza bruta**: Bloqueo tras 5 intentos fallidos de login (15 min)
- **Rate limiting**: 100 req/min (general) / 20 req/min (auth)
- **RBAC**: Middleware de autorización en todos los endpoints
- **OWASP Top 10**: Controles implementados (ver COMPLIANCE.md)
- **Audit Log**: Inmutable, registra todo POST/PUT/DELETE
- **HTTPS**: Obligatorio en producción (certificado CA reconocida)
- **Contraseñas**: bcrypt con ≥ 12 rounds

---

## API Documentation

Swagger UI disponible en ambientes no-producción:
```
http://localhost:3333/api/docs
```

Archivo OpenAPI 3.0: [backend/openapi/fonset-api.yaml](backend/openapi/fonset-api.yaml)

---

## Despliegue en Azure

```bash
# QA
docker-compose -f docker-compose.qa.yml up --build

# Producción: usar Azure DevOps Pipeline
# Ver: infrastructure/pipelines/azure-pipelines.yml
```

Recursos Azure utilizados:
- Azure Container Apps (backend + frontend)
- Azure Database for PostgreSQL Flexible Server
- Azure Key Vault (secretos)
- Azure Storage Account (archivos adjuntos)
- Azure Monitor + Application Insights
- Azure Container Registry

---

## Derechos Patrimoniales

El código fuente es propiedad de la **Secretaría de Seguridad y Convivencia Ciudadana —
Alcaldía de Medellín**. Se debe generar el documento de Cesión de Derechos Patrimoniales
conforme al artículo pertinente del contrato y al lineamiento DE-GTIC-043.

---

*Conforme a DE-GTIC-043 v5/2025, DE-GTIC-045 y Arquitectura iCloud SID — Alcaldía de Medellín*
