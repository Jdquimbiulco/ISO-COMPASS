# MATRIZ DE TRAZABILIDAD TÉCNICA (REQUISITOS VS CÓDIGO)
**Código de Producto de Trabajo:** `IS-MTR-002` (Actividad IS.3 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Responsable:** Martín Cordero (Líder Técnico - LT)  
**Versión:** final (rama `Version_Final`, diciembre de 2026)  
**Referencia Normativa:** Tabla 2 (RF), Tabla 3 (RNF) y Sección 4 de `Guia_Actividad_ISO_29110_ESPE.pdf`  

---

## 1. Trazabilidad de Requisitos Funcionales (RF-01 a RF-15)

| Código | Requisito Funcional (Guía ESPE) | Módulo | Capa | Archivos de Implementación Exactos | Símbolos / Modelos / Mecanismo | Verificación |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **RF-01** | Listar las 14 partes de la familia ISO/IEC 29110 agrupadas por tipo de documento (visión general, marco, perfiles, evaluación y guías). | **M1** | Presentación / Negocio / Datos | `src/app/(dashboard)/biblioteca/page.tsx`<br>`src/data/standard-chapters.ts`<br>`src/services/standards.service.ts` | `CHAPTERS`, `chapterFor()`, índice general, buscador sin tildes, `StandardsService.getAllStandards()` | `tests/unit/catalog.test.ts` (CAT-01) y `tests/unit/chapters.test.ts` (MAP-01..05); inspección de los 5 capítulos. |
| **RF-02** | Mostrar para cada parte una introducción redactada con paráfrasis propia y las fuentes consultadas. | **M2** | Presentación / Datos | `src/app/(dashboard)/normas/[code]/page.tsx`<br>`prisma/seed-data/iso-29110-standards.json` | `standard.introduction` (paráfrasis con cita APA), `sources`, `relatedCodes` | `tests/unit/catalog.test.ts` (CAT-04: toda introducción cita); referencias en `18_Referencias_APA.md`. |
| **RF-03** | Mostrar el mapa gráfico de la familia y permitir navegar desde él hacia la ficha de cada parte. | **M1** | Presentación | `src/components/biblioteca/family-map.tsx`<br>`src/data/standard-chapters.ts` | `FamilyMap` (vistas «Por capítulos» y «Ruta de perfiles») con enlaces `<Link href="/normas/...">` y etiqueta de acceso por nodo; un mapa por familia registrada | Navegación por clic y teclado hacia las 14 fichas; MAP-01..05. |
| **RF-04** | Incluir en cada ficha un botón para descargar o consultar el documento oficial respetando derechos de autor. | **M3** | Presentación / Datos | `src/app/(dashboard)/normas/[code]/page.tsx`<br>`src/services/standards.service.ts` | `accessLabels[standard.accessType]` (`FREE`, `ISO_PAID`, `INSTITUTIONAL`), `officialUrl`, enlace ISO OBP y Aviso de Copyright | Enlaces `https://www.iso.org` verificados (CAT-05) y etiqueta de tipo de acceso junto al botón. |
| **RF-05** | Registrar organizaciones o proyectos a evaluar (nombre, tamaño de equipo y perfil objetivo). | **M4** | Datos / Presentación | `prisma/schema.prisma`<br>`src/app/(dashboard)/evaluaciones/page.tsx`<br>`src/lib/evaluations-data.ts` | `EvaluationData.create()`, modelo `Organization` (`name`, `teamSize`, `targetProfile`) | Esquema Prisma sincronizado y vista piloto *AndesTech Solutions*. |
| **RF-06** | Presentar la lista de verificación de cada parte organizada por proceso, actividad y tarea. | **M2 / M4** | Presentación / Datos | `src/app/(dashboard)/normas/[code]/page.tsx`<br>`src/app/(dashboard)/evaluaciones/page.tsx`<br>`prisma/schema.prisma`<br>`prisma/seed-data/iso-29110-standards.json` | Modelos `Section` y `ChecklistItem` | CAT-02/CAT-03: ≥5 ítems por parte y 67 tareas del Perfil Básico en 10 actividades (GP.1–GP.4, IS.1–IS.6). |
| **RF-07** | Permitir marcar cada ítem como Cumple (`C`), Cumple parcialmente (`P`), No cumple (`NC`) o No aplica (`NA`). | **M4** | Negocio / Datos | `prisma/schema.prisma`<br>`src/core/types.ts`<br>`src/lib/evaluations-data.ts`<br>`src/app/api/evaluaciones/route.ts` | Enum `ResponseValue` (`C`, `P`, `NC`, `NA`), `EvaluationData.saveItemResponse()` | Prueba manual: evaluador guarda (200), consultor 403, anónimo 401. |
| **RF-08** | Adjuntar evidencias por ítem (archivo o enlace) y registrar observaciones, responsable y fecha. | **M4** | Datos / Negocio | `prisma/schema.prisma`<br>`src/lib/evaluations-data.ts`<br>`src/app/api/evaluaciones/evidencias/[id]/route.ts` | Modelos `EvaluationResponse` (`observations`, `assignedRole`, `evaluationDate`) y `Evidence` (`FILE`, `LINK`, `urlOrPath`) | Responsable y fecha también aparecen en la hoja «Detalle por ítem» del Excel (RP-05, INT-04). |
| **RF-09** | Calcular automáticamente el porcentaje de cumplimiento por norma, proceso y organización. | **M5** | Negocio (Puro) | `src/core/compliance-calculator.ts`<br>`src/services/evaluation.service.ts` | `calculateCompliance()`, `getEvaluationResults()` (por norma y por proceso) | CP-01..12 en `tests/unit/compliance-calculator.test.ts` (incluye $T - NA = 0$) e INT-01..03. |
| **RF-10** | Asignar el estado de aplicación de cada norma según las reglas de la Tabla 4. | **M5** | Negocio (Puro) | `src/core/status-evaluator.ts`<br>`prisma/schema.prisma` | `evaluateComplianceStatus()`, enum `ComplianceStatus` (`NOT_STARTED`, `INITIAL`, `IN_PROGRESS`, `NEARLY_CONFORMANT`, `CONFORMANT`) | `tests/unit/status-evaluator.test.ts`; un «C» sin evidencia impide «Conforme» (CP-11, CP-12). |
| **RF-11** | Mostrar un tablero con indicadores y gráficos del avance de cada norma. | **M5** | Presentación | `src/app/(dashboard)/tablero/page.tsx` | Tarjetas KPI, gráfico por proceso, historial y enlaces de descarga | AndesTech: línea base 78,81 % (En proceso) y seguimiento 82,79 % (Casi conforme). |
| **RF-12** | Listar las brechas (`NC` o `P`) con su acción de mejora sugerida. | **M5** | Negocio (Puro) | `src/core/gap-analyzer.ts`<br>`src/services/reports.service.ts` | `analyzeGaps()`, tipo `GapItem` (`BRECHA_TOTAL`, `BRECHA_PARCIAL`, `ALTA`/`MEDIA`) | BR-01..05; 17 brechas en la línea base AndesTech, ordenadas con prioridad ALTA primero. |
| **RF-13** | Exportar reportes de estado a PDF o a hoja de cálculo (CSV/Excel). | **M6** | Presentación / Negocio | `src/app/(dashboard)/reportes/page.tsx`<br>`src/app/api/reportes/[id]/route.ts`<br>`src/services/reports.service.ts` | `ReportsService.pdf()`, `.xlsx()`, `.csv()`, `reportFileName()` | RP-01..09 e INT-05 (los tres formatos coinciden); descarga verificada para los tres roles. |
| **RF-14** | Guardar el historial de evaluaciones para comparar el avance en el tiempo. | **M4 / M5** | Datos | `prisma/schema.prisma`<br>`src/app/(dashboard)/tablero/page.tsx` | Modelo `Evaluation` (`evaluationDate`, `compliancePercentage`, `status`) e historial en el tablero | Dos ciclos AndesTech (línea base y seguimiento) comparados en el tablero. |
| **RF-15** | Administrar normas, apartados, ítems, familias y usuarios con control de acceso por rol. | **M7** | Presentación / Negocio | `src/app/(dashboard)/admin/page.tsx`<br>`src/app/api/admin/route.ts`<br>`src/services/admin.service.ts`<br>`src/core/rbac.ts` | `AdminService.mutate()` (usuarios, familias, normas, apartados e ítems), HTTP `403` si el rol no es `ADMIN` | RB-01..08; prueba manual: alta de la familia ISO 9001 con norma, apartado e ítem, visible en la biblioteca y luego eliminada. |

---

## 2. Trazabilidad de Requisitos No Funcionales (RNF-01 a RNF-07)

| Código | Atributo | Criterio de Aceptación | Implementación y Evidencia en Código |
| :--- | :--- | :--- | :--- |
| **RNF-01** | Usabilidad | Marcar o iniciar checklist en < 3 clics desde la ficha de la norma. | En `src/app/(dashboard)/normas/[code]/page.tsx`, el botón de evaluación enlaza en 1 clic a `/evaluaciones?norma=[code]#checklist`; cada ítem se califica con un clic más. |
| **RNF-02** | Persistencia | Evaluaciones conservadas en base de datos PostgreSQL. | Esquema completo en `prisma/schema.prisma` conectado a Supabase mediante `src/lib/prisma.ts` (`DATABASE_URL` y `DIRECT_URL`). |
| **RNF-03** | Seguridad | Contraseñas cifradas y restricción por roles (`ADMIN`, `EVALUATOR`, `CONSULTANT`). | `hashPassword` / `verifyPassword` (`bcryptjs`) en `src/core/rbac.ts`, cookies firmadas HMAC-SHA256 en `src/services/auth.service.ts`, comprobación de origen en `src/lib/same-origin.ts`, validación en `src/app/api/admin/route.ts` y `src/app/api/evaluaciones/route.ts`, y login en `src/app/login/page.tsx`. |
| **RNF-04** | Rendimiento | Carga de ficha y lista en < 2 segundos. | Prisma `relationJoins`, sesión memorizada por petición (`React.cache`), consultas en paralelo en `getEvaluationContext` y esqueleto `src/app/(dashboard)/loading.tsx`. Medido: 0,02–0,32 s por pantalla en build de producción. |
| **RNF-05** | Mantenibilidad | Código en Git, arquitectura en 3 capas, README y comentarios. | Separación estricta `src/app` + `src/components` / `src/core` + `src/services` / `prisma` + `src/lib`; pipeline en `.github/workflows/ci.yml`; documentación en `README.md` y `1. Documentación/`. |
| **RNF-06** | Portabilidad | Instalación y ejecución reproducible en equipo distinto al de desarrollo. | Plantilla `.env.example`, contenedor opcional `docker-compose.yml`, scripts Prisma en `package.json` y `07_Manual_Tecnico_ISO_COMPASS.pdf`. |
| **RNF-07** | Accesibilidad | Contraste legible, textos alternativos y navegación por teclado. | Uso de `<nav>`, `<figure>`/`<figcaption>`, `<label htmlFor>`, `aria-live="polite"`, `aria-pressed`, `aria-hidden="true"` en iconos decorativos y estilos de foco visibles en `biblioteca/page.tsx`, `family-map.tsx`, `user-menu.tsx` y `normas/[code]/page.tsx`. |

---

## 3. Trazabilidad de Reglas de Negocio Transversales

| Regla de la Guía | Origen | Implementación Exacta |
| :--- | :--- | :--- |
| Fórmula $\text{Cumplimiento (\%)} = [(C + 0.5 \times P) / (T - NA)] \times 100$ | Sección 4.5 | `src/core/compliance-calculator.ts` (`calculateCompliance`) |
| Caso borde $(T - NA) \le 0 \implies 0.00\%$ (sin `NaN`) | Sección 4.5 | Guardas en `calculateCompliance` y pruebas CP en `tests/unit/compliance-calculator.test.ts` y `tests/compliance-calculator.test.mjs` |
| Prohibición de redistribuir PDFs de pago ISO | Sección 4.7 | Campo `accessType` (`FREE` vs `ISO_PAID` vs `INSTITUTIONAL`), sin binarios PDF en repo, aviso legal en `normas/[code]/page.tsx` |
| Extensibilidad a otras familias (ej. ISO 9001, ISO/IEC 25010) | Sección 4.1 | Modelo `Family` desacoplado en `prisma/schema.prisma` y CRUD en `src/services/admin.service.ts`; la biblioteca dibuja un mapa por cada familia registrada |

## Revisión del 13 de diciembre de 2026

En main (65c4bd7), la interfaz de Administración se implementa en `src/components/admin/admin-workspace.tsx`, con las vistas Usuarios y roles y Familias y normas. Las acciones siguen pasando por `/api/admin` y AdminService con autorización del lado del servidor.
