# DOCUMENTO DE ARQUITECTURA DE SOFTWARE (DAS)
**Código de Producto de Trabajo:** `IS-ARQ-001` (Actividad IS.3 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Estado:** `[VERIFICADO Y TRAZABLE A REQUISITOS]`  
**Responsable:** Martín Cordero (Líder Técnico - LT)  
**Fecha:** Noviembre 2026  

---

## 1. Propósito y Alcance Arquitectónico
Este documento describe la arquitectura de software de **ISO-COMPASS**, diseñada conforme a las prácticas de diseño arquitectónico y detallado (**IS.3**) del Perfil Básico de **ISO/IEC 29110-5-1-2:2011** y a la sección 4.8 de la guía del proyecto (*Tecnología y arquitectura*).

La arquitectura garantiza:
1. **Separación estricta en 3 capas limpias:** Presentación, Lógica de Negocio/Dominio y Datos.
2. **Extensibilidad sin recompilación:** El modelo relacional (`Family` → `Standard` → `Section` → `ChecklistItem`) admite nuevas familias de normas (por ejemplo, ISO 9001 o ISO/IEC 25010) desde el módulo de administración (`M7`) sin modificar código fuente.
3. **Resiliencia y rendimiento (`RNF-04`):** El catálogo base pre-empaquetado (`src/data/standards-data.ts`) y la estrategia híbrida de respaldo permiten renderizado instantáneo (< 50 ms) incluso ante latencia de red o durante generación estática (`generateStaticParams`).
4. **Cumplimiento legal (`Sección 4.7`):** Separación de metadatos descriptivos (paráfrasis propia) y enlaces oficiales externos diferenciados por `AccessType` (`FREE`, `ISO_PAID`, `INSTITUTIONAL`), sin almacenar copias protegidas en el servidor.

---

## 2. Vista de Arquitectura en 3 Capas Limpias

```mermaid
flowchart TD
    subgraph P["Capa 1: Presentación (Next.js App Router & UI)"]
        P1["src/app/page.tsx (Inicio)"]
        P2["src/app/(dashboard)/biblioteca/page.tsx (M1 Buscador y Mapa)"]
        P3["src/app/(dashboard)/normas/[code]/page.tsx (M2 Ficha & M3 Acceso)"]
        P4["src/app/(dashboard)/evaluaciones/page.tsx (M4 Checklists)"]
        P5["src/app/(dashboard)/tablero/page.tsx (M5 Tablero)"]
        P6["src/app/(dashboard)/reportes/page.tsx (M6 PDF/CSV)"]
        P7["src/app/(dashboard)/admin/page.tsx (M7 Admin RBAC)"]
        P8["src/components/biblioteca/* & src/components/layout/* & src/components/ui/*"]
        P9["src/app/api/auth/route.ts & src/app/api/admin/route.ts"]
    end

    subgraph N["Capa 2: Lógica de Negocio y Servicios (Dominio Puro)"]
        N1["src/core/compliance-calculator.ts (Fórmula Tabla 4)"]
        N2["src/core/status-evaluator.ts (Rangos de Estado)"]
        N3["src/core/gap-analyzer.ts (Detección de Brechas)"]
        N4["src/core/rbac.ts (Roles, Permisos y bcrypt)"]
        N5["src/services/standards.service.ts"]
        N6["src/services/evaluation.service.ts"]
        N7["src/services/reports.service.ts"]
        N8["src/services/auth.service.ts & admin.service.ts"]
    end

    subgraph D["Capa 3: Capa de Datos y Persistencia"]
        D1["src/lib/prisma.ts (Singleton PrismaClient)"]
        D2["prisma/schema.prisma (9 Modelos + 4 Enums)"]
        D3["src/data/standards-data.ts & standard-relations.ts"]
        D4["prisma/seed.ts & iso-29110-standards.json"]
        D5[("PostgreSQL en Supabase / Docker")]
    end

    P2 --> P8
    P8 --> N5
    P3 --> N5
    P4 --> N6
    P5 --> N1
    P6 --> N7
    P7 --> P9
    P9 --> N8

    N5 --> D3
    N6 --> N1
    N6 --> D1
    N7 --> N1
    N8 --> N4
    N8 --> D1

    N1 --> N2
    D1 --> D2
    D2 --> D5
    D4 --> D5
```

### 2.1 Responsabilidad de Cada Capa
| Capa | Directorios | Regla de Dependencia | Responsabilidades Clave |
| :--- | :--- | :--- | :--- |
| **1. Presentación** | `src/app/`, `src/components/` | Invoca servicios y `core`; **no** ejecuta SQL directo. | Renderizado SSR/SSG y componentes interactivos (`BibliotecaWorkspace`, `FamilyInteractiveMap`, `BibliotecaExplorer`, formularios y rutas API REST). |
| **2. Lógica de Negocio** | `src/core/`, `src/services/` | `src/core/` **no** importa React ni Prisma (dominio puro testeable). | Cálculo matemático oficial (`calculateCompliance`), evaluación de estados (`evaluateComplianceStatus`), brechas (`analyzeGaps`), RBAC (`getRolePermissions`) y orquestación de casos de uso. |
| **3. Datos** | `prisma/`, `src/lib/prisma.ts`, `src/data/` | Provee acceso tipado al almacenamiento. | Definición del esquema relacional PostgreSQL, singleton de conexión (`getPrismaClient`), catálogo semilla de las 13 partes y metadatos relacionales (`standard-relations.ts`). |

---

## 3. Modelo Entidad-Relación (Capa de Datos)

Implementado en `prisma/schema.prisma` sobre PostgreSQL:

```mermaid
erDiagram
    User ||--o{ Evaluation : "realiza"
    Family ||--o{ Standard : "agrupa"
    Standard ||--o{ Section : "contiene"
    Standard ||--o{ Evaluation : "evaluada_en"
    Section ||--o{ ChecklistItem : "incluye"
    Organization ||--o{ Evaluation : "posee"
    Evaluation ||--o{ EvaluationResponse : "registra"
    ChecklistItem ||--o{ EvaluationResponse : "respondido_en"
    EvaluationResponse ||--o{ Evidence : "sustentado_por"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        Role role
    }
    Family {
        string id PK
        string code UK
        string name
        string description
    }
    Standard {
        string id PK
        string familyId FK
        string code UK
        string title
        string shortTitle
        string edition
        StandardCategory category
        AccessType accessType
        string officialUrl
    }
    Section {
        string id PK
        string standardId FK
        string code
        string name
        int orderIndex
    }
    ChecklistItem {
        string id PK
        string sectionId FK
        string code
        string statement
        string expectedDeliverable
        string targetRole
    }
    Organization {
        string id PK
        string name
        int teamSize
        string targetProfile
    }
    Evaluation {
        string id PK
        string organizationId FK
        string standardId FK
        string evaluatorId FK
        float compliancePercentage
        ComplianceStatus status
    }
    EvaluationResponse {
        string id PK
        string evaluationId FK
        string itemId FK
        ResponseValue value
        string observations
        string assignedRole
    }
    Evidence {
        string id PK
        string responseId FK
        EvidenceType type
        string urlOrPath
        string title
    }
```

---

## 4. Flujos Arquitectónicos Principales

### 4.1 Flujo de Evaluación y Cálculo de Cumplimiento (M4 -> M5)
```mermaid
sequenceDiagram
    participant U as "Evaluador (UI M4)"
    participant S as "EvaluationService"
    participant C as "calculateCompliance (Core)"
    participant E as "evaluateComplianceStatus (Core)"
    participant DB as "PostgreSQL (Prisma)"

    U->>S: "saveItemResponse(evaluationId, itemId, value)"
    S->>DB: "upsert EvaluationResponse"
    S->>DB: "findMany respuestas vigentes + items de Standard"
    S->>C: "calculateCompliance(responses, totalItems)"
    C->>E: "evaluateComplianceStatus(percentage, empty)"
    E-->>C: "ComplianceStatus + label + interpretation"
    C-->>S: "ComplianceCalculationResult"
    S->>DB: "update Evaluation (percentage, status)"
    S-->>U: "Respuesta y cálculo actualizado"
```

### 4.2 Flujo de Seguridad y Control RBAC (M7 / RNF-03)
1. El cliente envía credenciales o cambio de rol a `/api/auth` (`src/app/api/auth/route.ts`).
2. `AuthService.authenticateUser` valida la contraseña mediante `verifyPassword` (`bcryptjs`, factor 10) contra Supabase o `FALLBACK_USERS`.
3. `createSessionToken` genera una cookie `httpOnly` firmada con `HMAC-SHA256` usando `process.env.AUTH_SECRET`.
4. Toda mutación en `/api/admin` (`POST`) invoca `AuthService.getCurrentSession()` y `getRolePermissions(session.role)` antes de permitir crear/editar usuarios, familias o normas (responde HTTP `403` si el rol no es `ADMIN`).

---

## 5. Justificación Tecnológica

| Componente | Tecnología Elegida | Justificación Técnica y Académica |
| :--- | :--- | :--- |
| **Frontend & Fullstack** | Next.js 14 (App Router) + React 18 + TypeScript 5 | Permite Server Components para carga rápida (`RNF-04`), pre-generación estática de fichas (`generateStaticParams`) y API Routes unificadas en un solo repositorio tipado. |
| **Estilos y Accesibilidad** | Tailwind CSS 3 + Lucide Icons | Diseño responsivo consistente, semántica HTML5 (`<search>`, `<figure>`, `<nav>`), contraste legible y soporte de teclado (`RNF-07`). |
| **Persistencia y ORM** | PostgreSQL (Supabase) + Prisma 5.22 | Integridad referencial estricta entre familias, normas, evaluaciones y evidencias; migraciones reproducibles y dualidad `DATABASE_URL` (PgBouncer puerto 6543) + `DIRECT_URL` (puerto 5432). |
| **Seguridad** | `bcryptjs` + Crypto HMAC-SHA256 | Cifrado unidireccional de contraseñas y firma de sesión sin exposición de secretos al navegador (`RNF-03`). |
| **Pruebas y CI** | `node:test` + GitHub Actions | Cero dependencias externas pesadas para pruebas unitarias y de integración que importan el código real (`tests/unit/*.test.ts`, `tests/integration/*.test.ts`, ejecutadas con `tsx`) y verificación automática de `npm run build` en `.github/workflows/ci.yml`. |
