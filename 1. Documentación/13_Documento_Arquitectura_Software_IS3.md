# DOCUMENTO DE ARQUITECTURA DE SOFTWARE (DAS)
**Código de Producto de Trabajo:** `IS-ARQ-001` (Actividad IS.3 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Estado:** `[VERIFICADO Y TRAZABLE A REQUISITOS]`  
**Responsable:** Martín Cordero (Líder Técnico - LT)  
**Fecha:** Noviembre 2026 (actualizado en diciembre de 2026 para la versión final, rama `Version_Final`)  

---

## 1. Propósito y Alcance Arquitectónico
Este documento describe la arquitectura de software de **ISO-COMPASS**, diseñada conforme a las prácticas de diseño arquitectónico y detallado (**IS.3**) del Perfil Básico de **ISO/IEC 29110-5-1-2:2011** y a la sección 4.8 de la guía del proyecto (*Tecnología y arquitectura*).

La arquitectura garantiza:
1. **Separación estricta en 3 capas limpias:** Presentación, Lógica de Negocio/Dominio y Datos.
2. **Extensibilidad sin recompilación:** El modelo relacional (`Family` → `Standard` → `Section` → `ChecklistItem`) admite nuevas familias de normas (por ejemplo, ISO 9001 o ISO/IEC 25010) desde el módulo de administración (`M7`) sin modificar código fuente.
3. **Rendimiento (`RNF-04`):** Las páginas se renderizan en el servidor contra PostgreSQL. Prisma usa `relationJoins` (las relaciones se cargan con JOIN en una sola consulta), la sesión se resuelve una sola vez por petición (`React.cache` en `AuthService`) y las consultas independientes de cada pantalla se lanzan en paralelo (`getEvaluationContext`). En la verificación final todas las pantallas respondieron entre 0,02 s y 0,32 s.
4. **Cumplimiento legal (`Sección 4.7`):** Separación de metadatos descriptivos (paráfrasis propia) y enlaces oficiales externos diferenciados por `AccessType` (`FREE`, `ISO_PAID`, `INSTITUTIONAL`), sin almacenar copias protegidas en el servidor.

---

## 2. Vista de Arquitectura en 3 Capas Limpias

```mermaid
flowchart TD
    subgraph P["Capa 1: Presentación (Next.js App Router & UI)"]
        P1["src/app/page.tsx (Inicio)"]
        P2["src/app/(dashboard)/biblioteca/page.tsx (M1 Buscador, Índice y Mapa)"]
        P3["src/app/(dashboard)/normas/[code]/page.tsx (M2 Ficha & M3 Acceso)"]
        P4["src/app/(dashboard)/evaluaciones/page.tsx (M4 Checklists)"]
        P5["src/app/(dashboard)/tablero/page.tsx (M5 Tablero)"]
        P6["src/app/(dashboard)/reportes/page.tsx (M6 PDF/Excel/CSV)"]
        P7["src/app/(dashboard)/admin/page.tsx (M7 Admin RBAC)"]
        P8["src/components/biblioteca/family-map.tsx & src/components/layout/* & src/components/ui/*"]
        P9["src/app/api/auth · api/admin · api/evaluaciones · api/reportes/[id]"]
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
        D1["src/lib/prisma.ts (Singleton PrismaClient) & src/lib/evaluations-data.ts"]
        D2["prisma/schema.prisma (9 Modelos + 7 Enums)"]
        D3["src/data/standards-data.ts & standard-chapters.ts"]
        D4["prisma/seed.ts & iso-29110-standards.json"]
        D5[("PostgreSQL en Supabase / Docker")]
    end

    P2 --> P8
    P2 --> N5
    P3 --> N5
    P4 --> N6
    P5 --> N1
    P6 --> N7
    P7 --> P9
    P9 --> N8

    N5 --> D1
    P8 --> D3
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
| **1. Presentación** | `src/app/`, `src/components/` | Invoca servicios y `core`; **no** ejecuta SQL directo. | Renderizado en servidor (SSR), componente interactivo `FamilyMap` (mapa por capítulos y ruta de perfiles), menú de usuario, formularios y rutas API REST. |
| **2. Lógica de Negocio** | `src/core/`, `src/services/` | `src/core/` **no** importa React ni Prisma (dominio puro testeable). | Cálculo matemático oficial (`calculateCompliance`), evaluación de estados (`evaluateComplianceStatus`), brechas (`analyzeGaps`), RBAC (`getRolePermissions`) y orquestación de casos de uso. |
| **3. Datos** | `prisma/`, `src/lib/prisma.ts`, `src/data/` | Provee acceso tipado al almacenamiento. | Definición del esquema relacional PostgreSQL, singleton de conexión (`getPrismaClient`), catálogo semilla de las 14 partes (`iso-29110-standards.json`) y agrupación por capítulos (`standard-chapters.ts`). |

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

    U->>S: "POST /api/evaluaciones → EvaluationData.saveItemResponse()"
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
2. `AuthService.authenticateUser` busca el usuario en PostgreSQL y valida la contraseña con `verifyPassword` (`bcryptjs`). No existe usuario de respaldo: sin base de datos no hay sesión. En producción se rechaza la contraseña de desarrollo `Password123!`.
3. `createSessionToken` genera una cookie `httpOnly` firmada con `HMAC-SHA256` (`AUTH_SECRET`) que solo guarda el id del usuario y la expiración; el rol se vuelve a leer de la base en cada petición.
4. Toda mutación (`POST` en `/api/admin` y `/api/evaluaciones`) comprueba el origen (`sameOrigin`), la sesión y `getRolePermissions(rol)`: `401` sin sesión, `403` si el rol no tiene permiso (p. ej. el consultor no puede calificar ni administrar).
5. Las descargas `/api/reportes/[id]?formato=pdf|xlsx|csv` exigen sesión (`401`), validan el formato (`400`) y la visibilidad de la evaluación (`404`).
6. Sin sesión solo se consultan la biblioteca y las fichas. `src/middleware.ts` redirige `/evaluaciones`, `/tablero`, `/reportes` y `/admin` a la biblioteca con un aviso flotante (`LoginRequiredToast`), y cada página vuelve a validar la sesión en el servidor. En el menú esas secciones muestran un candado y, al pulsarlas, aparece el aviso en lugar de navegar. Después del login se vuelve a la sección pedida (`?next=`), solo si es una ruta interna.

---

## 5. Justificación Tecnológica

| Componente | Tecnología Elegida | Justificación Técnica y Académica |
| :--- | :--- | :--- |
| **Frontend & Fullstack** | Next.js 14 (App Router) + React 18 + TypeScript 5 | Server Components para carga rápida (`RNF-04`), `loading.tsx` como esqueleto durante la navegación y API Routes en un solo repositorio tipado. |
| **Estilos y Accesibilidad** | Tailwind CSS 3 + Lucide Icons | Diseño responsivo consistente, semántica HTML5 (`<nav>`, `<figure>`, `<label>`), contraste legible y soporte de teclado (`RNF-07`). |
| **Reportes** | `jspdf` + `jspdf-autotable`, `xlsx` (SheetJS) | PDF apaisado, libro Excel con hojas Resumen, Matriz de brechas y Detalle por ítem, y CSV con BOM y neutralización de fórmulas (RF-13). |
| **Persistencia y ORM** | PostgreSQL (Supabase) + Prisma 5.22 (`relationJoins`) | Integridad referencial estricta entre familias, normas, evaluaciones y evidencias; migraciones reproducibles y dualidad `DATABASE_URL` (PgBouncer puerto 6543) + `DIRECT_URL` (puerto 5432). |
| **Seguridad** | `bcryptjs` + Crypto HMAC-SHA256 | Cifrado unidireccional de contraseñas y firma de sesión sin exposición de secretos al navegador (`RNF-03`). |
| **Pruebas y CI** | `node:test` + GitHub Actions | 77 pruebas automatizadas (`npm test`, ejecutadas con `tsx --test`): unitarias en `tests/unit/` (fórmula, estados, brechas, RBAC, catálogo, capítulos y reportes) e integración en `tests/integration/report-pipeline.test.ts` con el piloto AndesTech. `.github/workflows/ci.yml` corre las pruebas y `npm run build`. |

## Revisión del 13 de diciembre de 2026

En main (65c4bd7), la interfaz de Administración se implementa en `src/components/admin/admin-workspace.tsx`, con las vistas Usuarios y roles y Familias y normas. Las acciones siguen pasando por `/api/admin` y AdminService con autorización del lado del servidor.
