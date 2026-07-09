# Estrategia SEO y OKRs

## SEO

### Arquitectura de contenido público (indexable)

El producto es de pago, pero el motor de adquisición es contenido gratuito
generado desde el mismo banco de datos:

| Página | Ruta | Fuente | Intención de búsqueda |
|---|---|---|---|
| Landing por convocatoria | `/convocatorias/[slug]` | tabla `convocatorias` (ISR, revalida 1h) | "convocatoria CNSC territorial 2026" |
| Guía por competencia | `/guias/[competencia]` | `competencias` + `temas` + artículos editoriales | "cómo estudiar competencias funcionales CNSC" |
| Pregunta del día (pública) | `/pregunta-del-dia` | 1 pregunta gratuita rotada con explicación completa | "preguntas SIMO con respuestas" |
| Simulacro gratuito | `/simulacro-gratis/[slug]` | exams con `is_premium=false` | "simulacro CNSC gratis" |
| Blog/actualidad normativa | `/blog/[slug]` | MDX editorial | "Ley 1437 de 2011 resumen" |

### SEO técnico

- **SSR/ISR con Next.js**: HTML completo al crawler, `revalidate` por tipo de página.
- Core Web Vitals como presupuesto de CI (Lighthouse CI falla el build si LCP > 2.5s,
  requisito ya impuesto por la meta de <2s en 3G).
- Datos estructurados: `Quiz`, `FAQPage`, `Course` (schema.org) en páginas públicas —
  elegibles para rich results de preguntas.
- Sitemap dinámico segmentado (convocatorias/guías/blog) + `hreflang es-CO`.
- Estrategia de enlazado: cada pregunta pública enlaza a su guía de competencia y
  a la convocatoria; los foros públicos (solo lectura para anónimos) generan
  long-tail ("por qué la nulidad simple procede contra actos generales").
- Ventaja sobre simotest.com: su contenido vive detrás de login; nuestro banco
  gratuito + explicaciones indexables captura la demanda informacional.

## OKRs (primeros 2 trimestres post-lanzamiento)

### O1 — Producto que aprueba gente (norte del negocio)

| KR | Meta |
|---|---|
| Tasa de aprobación de usuarios activos ≥ 8 sem vs. tasa base CNSC | ≥ 2× |
| Precisión del modelo predictivo (AUC sobre resultados reales) | ≥ 0.80 |
| Utilidad del tutor IA (👍 / total de votos) | ≥ 85% |

### O2 — Crecimiento y adquisición

| KR | Meta |
|---|---|
| Usuarios registrados | 50.000 |
| Tráfico orgánico mensual (páginas públicas) | 200.000 sesiones |
| Conversión registro → suscripción de pago | ≥ 6% |
| CAC vía orgánico vs. pagado | ≤ 40% del pagado |

### O3 — Retención y hábito

| KR | Meta |
|---|---|
| DAU/MAU | ≥ 35% |
| Usuarios con racha ≥ 7 días | ≥ 25% de activos |
| Píldora diaria completada (usuarios con notificación activa) | ≥ 40% |
| Churn mensual de suscriptores | ≤ 8% |

### O4 — Excelencia técnica

| KR | Meta |
|---|---|
| p95 de `answerQuestion` (con cache IA) | < 400ms |
| LCP en 3G (Moto G4 simulado) | < 2s |
| Disponibilidad en día de examen | 99.95% |
| Cobertura de tests módulos críticos (intentos, pagos) | ≥ 85% |

### Métricas guardarraíl (no-objetivo, se monitorean)

- Quejas de protección de datos: 0 incidentes.
- Tasa de explicaciones IA reportadas como incorrectas: < 1% (revisión editorial semanal).
- Costo de infraestructura por usuario activo: < $0.06 USD/mes.
