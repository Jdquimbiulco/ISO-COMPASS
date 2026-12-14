# ISO-COMPASS 2.0 | Sistema «ISO-Guía 29110»

> **Universidad de las Fuerzas Armadas ESPE**  
> **Departamento de Ciencias de la Computación — Carrera de Ingeniería de Software**  
> **Asignatura:** Aseguramiento de la Calidad del Software  
> **Docente:** Ing. Diego Gamboa Mgtr.  
> **Unidad:** Normas para entidades muy pequeñas (VSE): ISO/IEC 29110  
> **Proyecto Final Parcial 2**

---

## 1. Descripción General

**ISO-COMPASS** es una aplicación web diseñada como **biblioteca digital interactiva**, **herramienta de autoevaluación** y **tablero de control de madurez** para la familia de normas **ISO/IEC 29110**, orientada a Entidades Muy Pequeñas (*Very Small Entities - VSEs*, equipos de hasta 25 personas).

### Despliegue y cuenta de prueba

- [Abrir ISO-COMPASS en Vercel](https://iso-compass.vercel.app).
- La biblioteca y las fichas son públicas. Evaluaciones, Tablero, Reportes y Administración requieren sesión y permisos.
- **Cuenta de prueba para el docente:** `evaluador@espe.edu.ec`, rol Evaluador. La contraseña se comparte por el canal académico de entrega.
- El 13 de diciembre de 2026 se comprobó el acceso desde la cuenta evaluadora a Evaluaciones y Reportes.

---

## 2. Módulos del Sistema

| Módulo | Ruta | Funcionalidades principales |
| :--- | :--- | :--- |
| **M1. Biblioteca digital** | `/biblioteca` | Índice por capítulos según audiencia, buscador por palabra clave/código y mapa visual interactivo de la familia ISO/IEC 29110 (14 partes de la Tabla 6). |
| **M2. Ficha técnica** | `/normas/[code]` | Propósito, edición vigente, audiencia objetivo, perfiles relacionados, introducción en paráfrasis propia con fuentes APA y apartados del checklist. |
| **M3. Acceso oficial** | `/normas/[code]` | Enlaces verificados a *ISO Publicly Available Standards* o al catálogo oficial de ISO, indicando tipo de acceso (`Acceso libre`, `Catálogo ISO`, `Institucional`) sin redistribuir PDFs con copyright. |
| **M4. Listas de verificación** | `/evaluaciones` | Evaluación por apartado e ítem (`Cumple`, `Cumple parcialmente`, `No cumple`, `No aplica`), observaciones, responsable, fecha y adjunto de evidencias (archivo o enlace). Incluye las **67 tareas GP e IS** del Perfil Básico (`29110-5-1-2`). |
| **M5. Tablero de estado** | `/tablero` | Porcentaje de cumplimiento por norma, proceso (`GP` vs `IS`) y organización; estado automático (Tabla 4); gráficos interactivos con Recharts; historial y matriz de brechas (*gaps*). |
| **M6. Reportes** | `/reportes` | Exportación en **PDF** (con membrete institucional ESPE), **Excel (`.xlsx`)** y **CSV**, con resumen ejecutivo, matriz de brechas priorizada y detalle por ítem. |
| **M7. Administración** | `/admin` | Gestión de usuarios con contraseñas cifradas (`bcryptjs`) y roles RBAC; registro extensible de nuevas familias de normas (ej. ISO 9001, ISO/IEC 25010), apartados e ítems sin modificar código fuente. |

---

## 3. Reglas de Negocio y Cálculo de Cumplimiento

### Fórmula Oficial de Cumplimiento
Implementada en [`src/core/compliance-calculator.ts`](src/core/compliance-calculator.ts):

$$\text{Cumplimiento (\%)} = \left[ \frac{C + 0.5 \times P}{T - NA} \right] \times 100$$

* $C$: Ítems marcados como **Cumple** (valor `1.0`).
* $P$: Ítems marcados como **Cumple parcialmente** (valor `0.5`).
* $T$: Total de ítems evaluables de la norma.
* $NA$: Ítems marcados como **No aplica** (se excluyen del denominador).
* Si $(T - NA) \le 0$ o no existen ítems evaluados, el resultado es `0%`. Además, para alcanzar el estado **Conforme (100%)**, los ítems cumplidos deben contar con evidencia adjunta.

### Estados de Aplicación (Tabla 4)
* `0%` (sin ítems evaluados): **No iniciado**
* `1%` a `39.99%`: **En inicio**
* `40%` a `79.99%`: **En progreso**
* `80%` a `99.99%`: **Casi conforme**
* `100%` (con evidencia): **Conforme**

---

## 4. Stack Tecnológico y Arquitectura

### Stack Tecnológico

| Capa / Área | Tecnologías Utilizadas |
| :--- | :--- |
| **Framework & Frontend** | Next.js 14 (App Router), React 18, TypeScript 5, Tailwind CSS 3, Lucide Icons |
| **Visualización & Reportes** | Recharts (gráficos del tablero), `jspdf` + `jspdf-autotable` (PDF), SheetJS `xlsx` (Excel/CSV) |
| **Validación & Seguridad** | Zod (validación de esquemas), `bcryptjs` (cifrado de contraseñas), HMAC-SHA256 (cookies de sesión `HttpOnly`) |
| **Backend & Base de Datos** | Next.js Route Handlers (`/api/*`), Prisma ORM 5 (`relationJoins`), PostgreSQL en **Supabase** |
| **Calidad, Pruebas & CI/CD** | `node:test` + `tsx` (77 pruebas automatizadas), GitHub Actions (CI), Vercel (despliegue) |

### Arquitectura en 3 Capas Limpias

El sistema separa **Presentación**, **Dominio/Negocio** y **Datos**:

```text
ISO-COMPASS/
├── prisma/
│   ├── schema.prisma                  # Modelos: User, Family, Standard, Section, ChecklistItem, Organization, Evaluation, EvaluationResponse, Evidence
│   ├── seed.ts                        # Inicialización de normas, cuentas RBAC y caso piloto AndesTech
│   └── seed-data/
│       └── iso-29110-standards.json   # Catálogo de 14 partes + 67 tareas GP/IS del Perfil Básico
├── src/
│   ├── app/                           # [Presentación] Páginas, layouts y Route Handlers (/api/*)
│   ├── components/                    # [Presentación] UI atómica, mapa de familia, checklists, gráficos y admin
│   ├── core/                          # [Dominio Puro] Cálculo, estados, análisis de brechas y RBAC
│   ├── services/                      # [Orquestación] Servicios de normas, auth, evaluaciones, reportes y admin
│   ├── data/                          # Capítulos de la biblioteca y catálogo estructurado
│   ├── lib/                           # Cliente Prisma singleton, consultas de evaluación y helpers de acceso
│   └── middleware.ts                  # Protección de rutas y control de acceso por sesión
├── tests/
│   ├── unit/                          # Pruebas unitarias (fórmula, estados, brechas, RBAC, catálogo, reportes)
│   ├── integration/                   # Flujo completo AndesTech: evaluación → tablero → reportes
│   └── compliance-calculator.test.mjs # Pruebas base del motor de cálculo y seguridad
├── 1. Documentación/                  # Entregables académicos GP/IS, manuales, informes y presentación
└── .github/workflows/ci.yml           # Pipeline de CI (Prisma + 77 pruebas + Build)
```

---

## 5. Equipo de Trabajo y Roles ISO/IEC 29110

| Integrante | Rol ISO/IEC 29110 | Responsabilidades Principales |
| :--- | :--- | :--- |
| **Juan Quimbiulco** | Gestor de Proyecto (GP) / Programador (PR) | Configuración Supabase/Prisma, autenticación cifrada y RBAC, módulo M7 (Administración), paráfrasis partes 1-1, 3-1 y 3-2, artefactos GP. |
| **Martín Cordero** | Líder Técnico (LT) | Arquitectura en 3 capas, biblioteca, buscador, mapa interactivo (M1), fichas técnicas y derechos de autor (M2/M3), manual técnico y trazabilidad. |
| **Stiven Díaz** | Programador (PR) | Listas de verificación interactivas y evidencias (M4), gráficos de cumplimiento en tablero (M5), validación de las 67 tareas GP/IS, manual de usuario. |
| **Alex Cuzco** | Analista y Diseñador (AN / DIS) / QA | Reportes PDF/Excel/CSV (M6), evaluación piloto *AndesTech Solutions*, pruebas automatizadas, SRS e informe de pruebas. |

---

## 6. Instalación y Ejecución Local

### Prerrequisitos
* **Node.js** v20 o superior.
* Base de datos PostgreSQL (Supabase o local vía `docker-compose.yml`).

### Pasos
```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Completar DATABASE_URL, DIRECT_URL y AUTH_SECRET en .env

# 3. Generar el cliente de Prisma
npx prisma generate

# 4. Sincronizar esquema y cargar datos iniciales (opcional si la BD ya está poblada)
npx prisma db push
npm run db:seed

# 5. Iniciar servidor de desarrollo
npm run dev
```
Abrir [http://localhost:3000](http://localhost:3000).

---

## 7. Pruebas Automatizadas e Integración Continua

El proyecto cuenta con **77 pruebas automatizadas** (unitarias y de integración) ejecutadas mediante `node:test` + `tsx`, sin dependencia de red:

```bash
npm test
```

* **Verificación de tipos y build de producción:**
  ```bash
  npx tsc --noEmit && npm run build
  ```
* **CI en GitHub Actions:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) ejecuta `prisma generate`, `npm test` y `npm run build` automáticamente en cada `push` o `Pull Request` hacia `main`.

---

## 8. Documentación y entregables

Revisión del 13 de diciembre de 2026 basada en [main, commit 65c4bd7](https://github.com/Jdquimbiulco/ISO-COMPASS/commit/65c4bd7).

| Entregable | Acceso |
| --- | --- |
| 1. Código fuente e historial | [Repositorio](https://github.com/Jdquimbiulco/ISO-COMPASS) y [commits de main](https://github.com/Jdquimbiulco/ISO-COMPASS/commits/main/). |
| 2. Aplicación y usuario de prueba | [ISO-COMPASS en Vercel](https://iso-compass.vercel.app) y cuenta indicada en la sección de acceso. |
| 3. Informe técnico | [Informe técnico final en PDF (APA 7)](1.%20Documentaci%C3%B3n/Informe_Tecnico_ISO_COMPASS_APA7.pdf). |
| 4. Evidencias del Perfil Básico | [Carpeta comprimida](1.%20Documentaci%C3%B3n/12_Evidencias_GP_IS_v2.zip), [informe de pruebas](1.%20Documentaci%C3%B3n/09_Informe_Pruebas_ISO_COMPASS.pdf) y [acta de aceptación pendiente de firma](1.%20Documentaci%C3%B3n/05_Acta_de_Aceptacion_del_Cliente_GP4.md). |
| 5. Manuales | [Manual de usuario](1.%20Documentaci%C3%B3n/06_Manual_de_Usuario_ISO_COMPASS.pdf) y [manual técnico de instalación](1.%20Documentaci%C3%B3n/07_Manual_Tecnico_ISO_COMPASS.pdf). |
| 6. Evaluación de ejemplo | Seguimiento ficticio de AndesTech generado por ISO-COMPASS. [PDF](1.%20Documentaci%C3%B3n/10_AndesTech_Piloto.pdf), [Excel](1.%20Documentaci%C3%B3n/10_AndesTech_Piloto.xlsx) y [CSV](1.%20Documentaci%C3%B3n/10_AndesTech_Piloto.csv). |
| 7. Defensa | [Presentación final en PDF](1.%20Documentaci%C3%B3n/ISO-COMPASS%202.0%20-%20Equipo%20y%20tecnolog%C3%ADas.pptx.pdf). |

Fuentes editables. [Enunciado](1.%20Documentaci%C3%B3n/01_Enunciado_%20del_Trabajo_GP1.md), [plan](1.%20Documentaci%C3%B3n/02_Plan_del_Proyecto_GP2.md), [actas](1.%20Documentaci%C3%B3n/03_Actas_de_Reunion_y_Avance_GP2.md), [cambios](1.%20Documentaci%C3%B3n/04_Registro_Solicitudes_de_Cambio_GP3.md), [requisitos](1.%20Documentaci%C3%B3n/15_Especificacion_Requisitos_Software_IS2.md), [arquitectura](1.%20Documentaci%C3%B3n/13_Documento_Arquitectura_Software_IS3.md), [trazabilidad](1.%20Documentaci%C3%B3n/14_Matriz_Trazabilidad_Tecnica_IS3.md), [detalle de pruebas](1.%20Documentaci%C3%B3n/16_Informe_Pruebas_Automatizadas_IS5.md), [declaración de uso de IA](1.%20Documentaci%C3%B3n/17_Declaracion_Uso_IA.md) y [referencias](1.%20Documentaci%C3%B3n/18_Referencias_APA.md).
