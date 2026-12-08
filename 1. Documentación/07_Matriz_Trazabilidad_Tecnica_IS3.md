# MATRIZ DE TRAZABILIDAD TÉCNICA (REQUISITOS VS CÓDIGO)
**Código de Producto de Trabajo:** `IS-MTR-002` (Actividad IS.3 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Responsable:** Martín Cordero (Líder Técnico - LT)  
**Referencia Normativa:** Tabla 2 (RF), Tabla 3 (RNF) y Sección 4 de `Guia_Actividad_ISO_29110_ESPE.pdf`  

---

## 1. Trazabilidad de Requisitos Funcionales (RF-01 a RF-15)

| Código | Requisito Funcional (Guía ESPE) | Módulo | Capa | Archivos de Implementación Exactos | Símbolos / Modelos / Mecanismo | Verificación |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **RF-01** | Listar las 13 partes de la familia ISO/IEC 29110 agrupadas por tipo de documento (visión general, marco, perfiles, evaluación y guías). | **M1** | Presentación / Negocio / Datos | `src/app/(dashboard)/biblioteca/page.tsx`<br>`src/components/biblioteca/biblioteca-explorer.tsx`<br>`src/data/standard-relations.ts`<br>`src/services/standards.service.ts` | `DOCUMENT_GROUPS`, `BibliotecaExplorer`, `StandardsService.getAllStandards()` | Inspección visual de los 5 capítulos (`OVERVIEW`, `FRAMEWORK`, `SPECIFICATIONS`, `GUIDELINES`, `ASSESSMENT`). |
| **RF-02** | Mostrar para cada parte una introducción redactada con paráfrasis propia y las fuentes consultadas. | **M2** | Presentación / Datos | `src/app/(dashboard)/normas/[code]/page.tsx`<br>`src/data/standards-data.ts`<br>`src/data/standard-relations.ts`<br>`prisma/seed-data/iso-29110-standards.json` | `standard.introduction`, `standard.purpose`, `STANDARD_RELATIONS[code].apaReferences` | Revisión anti-plagio (Sección 10) y citas APA 7 en cada ficha `/normas/[code]`. |
| **RF-03** | Mostrar el mapa gráfico de la familia y permitir navegar desde él hacia la ficha de cada parte. | **M1** | Presentación | `src/components/biblioteca/family-interactive-map.tsx`<br>`src/components/biblioteca/biblioteca-workspace.tsx` | `FamilyInteractiveMap` (modos: Mapa por Capítulos y Ruta Progresiva VSE) con enlaces `<Link href="/normas/...">` | Navegación directa por clic y teclado hacia las 13 fichas. |
| **RF-04** | Incluir en cada ficha un botón para descargar o consultar el documento oficial respetando derechos de autor. | **M3** | Presentación / Datos | `src/app/(dashboard)/normas/[code]/page.tsx`<br>`src/data/standards-data.ts`<br>`src/data/standard-relations.ts` | `getAccessConfig(standard.accessType)` (`FREE`, `ISO_PAID`, `INSTITUTIONAL`), `officialUrl`, enlace ISO OBP y Aviso de Copyright | Verificación de enlaces externos a `iso.org` y etiqueta explícita de tipo de acceso junto al botón. |
| **RF-05** | Registrar organizaciones o proyectos a evaluar (nombre, tamaño de equipo y perfil objetivo). | **M4** | Datos / Presentación | `prisma/schema.prisma`<br>`src/app/(dashboard)/evaluaciones/page.tsx` | Modelo `Organization` (`name`, `teamSize`, `targetProfile`) | Esquema Prisma sincronizado y vista piloto *AndesTech Solutions*. |
| **RF-06** | Presentar la lista de verificación de cada parte organizada por proceso, actividad y tarea. | **M2 / M4** | Presentación / Datos | `src/app/(dashboard)/normas/[code]/page.tsx`<br>`src/app/(dashboard)/evaluaciones/page.tsx`<br>`prisma/schema.prisma`<br>`src/data/standards-data.ts` | Modelos `Section` y `ChecklistItem` (`GP`, `IS`, etc.) | Carga completa de los apartados GP.1–GP.7 e IS.1–IS.6 en `29110-5-1-2` y ≥5 ítems por norma. |
| **RF-07** | Permitir marcar cada ítem como Cumple (`C`), Cumple parcialmente (`P`), No cumple (`NC`) o No aplica (`NA`). | **M4** | Negocio / Datos | `prisma/schema.prisma`<br>`src/core/types.ts`<br>`src/services/evaluation.service.ts` | Enum `ResponseValue` (`C`, `P`, `NC`, `NA`), `EvaluationService.saveItemResponse()` | Validación de persistencia vía `prisma.evaluationResponse.upsert`. |
| **RF-08** | Adjuntar evidencias por ítem (archivo o enlace) y registrar observaciones, responsable y fecha. | **M4** | Datos / Negocio | `prisma/schema.prisma`<br>`src/services/evaluation.service.ts` | Modelos `EvaluationResponse` (`observations`, `assignedRole`, `evaluationDate`) y `Evidence` (`FILE`, `LINK`, `urlOrPath`) | Integridad referencial en cascada en `schema.prisma`. |
| **RF-09** | Calcular automáticamente el porcentaje de cumplimiento por norma, proceso y organización. | **M5** | Negocio (Puro) | `src/core/compliance-calculator.ts`<br>`src/services/evaluation.service.ts`<br>`tests/unit/compliance-calculator.test.ts` | `calculateCompliance(responses, totalExpectedItems)` | Pruebas `CP-01` a `CP-10` (incluye el caso borde $T - NA = 0$) e `INT-01`. Ver `IS-PRU-001`. |
| **RF-10** | Asignar el estado de aplicación de cada norma según las reglas de la Tabla 4. | **M5** | Negocio (Puro) | `src/core/status-evaluator.ts`<br>`prisma/schema.prisma` | `evaluateComplianceStatus()`, enum `ComplianceStatus` (`NOT_STARTED`, `INITIAL`, `IN_PROGRESS`, `NEARLY_CONFORMANT`, `CONFORMANT`) | Pruebas de límites `EST` en `tests/unit/status-evaluator.test.ts`. |
| **RF-11** | Mostrar un tablero con indicadores y gráficos del avance de cada norma. | **M5** | Presentación | `src/app/(dashboard)/tablero/page.tsx` | Tarjetas KPI, fórmula visible e indicadores de cumplimiento | Visualización de indicadores para *AndesTech Solutions*. |
| **RF-12** | Listar las brechas (`NC` o `P`) con su acción de mejora sugerida. | **M5** | Negocio (Puro) | `src/core/gap-analyzer.ts`<br>`src/services/reports.service.ts` | `analyzeGaps()`, tipo `GapItem` (`BRECHA_TOTAL`, `BRECHA_PARCIAL`, `ALTA`/`MEDIA`) | Generación automática de acciones recomendadas por rol. |
| **RF-13** | Exportar reportes de estado a PDF o a hoja de cálculo (CSV/Excel). | **M6** | Presentación / Negocio | `src/app/(dashboard)/reportes/page.tsx`<br>`src/app/api/reportes/[id]/route.ts`<br>`src/core/report-builder.ts`<br>`src/services/reports.service.ts`<br>`src/services/report-pdf.ts`<br>`src/services/report-excel.ts` | `ReportsService.buildReport()`, `generateEvaluationPdf()` (membrete ESPE, `jspdf-autotable`), `generateEvaluationExcel()` (3 hojas, `xlsx`), `buildGapCsv()` (RFC 4180, BOM, anti-inyección) | Pruebas `RP-01` a `RP-08` e `INT-03` a `INT-06`; descarga de extremo a extremo desde `/reportes` (PDF, XLSX, CSV). |
| **RF-14** | Guardar el historial de evaluaciones para comparar el avance en el tiempo. | **M4 / M5** | Datos | `prisma/schema.prisma` | Modelo `Evaluation` (`evaluationDate`, `compliancePercentage`, `status`, `createdAt`) | Múltiples registros históricos por `Organization` y `Standard`. |
| **RF-15** | Administrar normas, apartados, ítems, familias y usuarios con control de acceso por rol. | **M7** | Presentación / Negocio | `src/app/(dashboard)/admin/page.tsx`<br>`src/app/api/admin/route.ts`<br>`src/services/admin.service.ts`<br>`src/core/rbac.ts` | `AdminService` (`createUser`, `createFamily`, `upsertStandard`), protección HTTP `403` por rol `ADMIN` | Verificación de permisos RBAC y extensibilidad multi-familia. |

---

## 2. Trazabilidad de Requisitos No Funcionales (RNF-01 a RNF-07)

| Código | Atributo | Criterio de Aceptación | Implementación y Evidencia en Código |
| :--- | :--- | :--- | :--- |
| **RNF-01** | Usabilidad | Marcar o iniciar checklist en < 3 clics desde la ficha de la norma. | En `src/app/(dashboard)/normas/[code]/page.tsx`, el botón **«Evaluar Esta Norma»** enlaza en 1 clic a `/evaluaciones?norma=[code]`. |
| **RNF-02** | Persistencia | Evaluaciones conservadas en base de datos PostgreSQL. | Esquema completo en `prisma/schema.prisma` conectado a Supabase mediante `src/lib/prisma.ts` (`DATABASE_URL` y `DIRECT_URL`). |
| **RNF-03** | Seguridad | Contraseñas cifradas y restricción por roles (`ADMIN`, `EVALUATOR`, `CONSULTANT`). | `hashPassword` / `verifyPassword` (`bcryptjs`) en `src/core/rbac.ts`, cookies firmadas HMAC-SHA256 en `src/services/auth.service.ts`, validación en `src/app/api/admin/route.ts` y login en `src/app/login/page.tsx`. |
| **RNF-04** | Rendimiento | Carga de ficha y lista en < 2 segundos. | `generateStaticParams` en `src/app/(dashboard)/normas/[code]/page.tsx` y lectura en memoria <50 ms desde `src/data/standards-data.ts` en `StandardsService`. |
| **RNF-05** | Mantenibilidad | Código en Git, arquitectura en 3 capas, README y comentarios. | Separación estricta `src/app` + `src/components` / `src/core` + `src/services` / `prisma` + `src/lib`; pipeline en `.github/workflows/ci.yml`; documentación en `README.md` y `1. Documentación/`. |
| **RNF-06** | Portabilidad | Instalación y ejecución reproducible en equipo distinto al de desarrollo. | Plantilla `.env.example`, contenedor opcional `docker-compose.yml`, scripts Prisma en `package.json` y Manual Técnico `08_Manual_Tecnico_Instalacion_RNF06.md`. |
| **RNF-07** | Accesibilidad | Contraste legible, textos alternativos y navegación por teclado. | Uso de `<search>`, `<nav>`, `<figure>`/`<figcaption>`, `<label htmlFor>`, `aria-live="polite"`, `aria-pressed`, `aria-hidden="true"` en iconos decorativos y `:focus-visible` en `biblioteca-explorer.tsx`, `family-interactive-map.tsx` y `normas/[code]/page.tsx`. |

---

## 3. Trazabilidad de Reglas de Negocio Transversales

| Regla de la Guía | Origen | Implementación Exacta |
| :--- | :--- | :--- |
| Fórmula $\text{Cumplimiento (\%)} = [(C + 0.5 \times P) / (T - NA)] \times 100$ | Sección 4.5 | `src/core/compliance-calculator.ts` (`calculateCompliance`) |
| Caso borde $(T - NA) \le 0 \implies 0.00\%$ (sin `NaN`) | Sección 4.5 | Guardas en `calculateCompliance` líneas 43–49 y prueba `CP-06` en `tests/unit/compliance-calculator.test.ts` |
| Prohibición de redistribuir PDFs de pago ISO | Sección 4.7 | Campo `accessType` (`FREE` vs `ISO_PAID` vs `INSTITUTIONAL`), sin binarios PDF en repo, aviso legal en `normas/[code]/page.tsx` |
| Extensibilidad a otras familias (ej. ISO 9001, ISO/IEC 25010) | Sección 4.1 | Modelo `Family` desacoplado en `prisma/schema.prisma` y CRUD en `src/services/admin.service.ts` |
