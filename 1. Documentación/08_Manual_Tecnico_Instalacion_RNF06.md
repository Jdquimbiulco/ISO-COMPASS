# MANUAL TÉCNICO DE INSTALACIÓN Y CONFIGURACIÓN (RNF-06)
**Código de Producto de Trabajo:** `IS-MAN-003` (Actividades IS.6 y RNF-06 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Responsable:** Martín Cordero (Líder Técnico - LT)  
**Objetivo:** Garantizar la portabilidad e instalación reproducible del sistema en cualquier equipo distinto al de desarrollo (Windows, macOS o Linux).

---

## 1. Requisitos Previos del Entorno
Antes de iniciar la instalación, verifique contar con las siguientes herramientas en el equipo destino:

| Herramienta | Versión Mínima / Recomendada | Propósito | Verificación en Terminal |
| :--- | :--- | :--- | :--- |
| **Node.js** | v18.18+ (Recomendada: **v20 LTS**) | Entorno de ejecución de Next.js 14, Prisma y `node:test`. | `node -v` |
| **npm** | v9+ o v10+ | Gestor de paquetes y scripts del proyecto. | `npm -v` |
| **Git** | v2.30+ | Clonación y control de versiones. | `git --version` |
| **PostgreSQL** | **Supabase Cloud** o **Docker Desktop** (PostgreSQL 16) | Persistencia relacional (`RNF-02`). | `docker --version` (si usa local) |

---

## 2. Descarga del Código Fuente e Instalación de Dependencias

1. **Clonar el repositorio oficial:**
   ```bash
   git clone <url-del-repositorio>
   cd ISO-COMPASS_MV
   ```

2. **Instalar las dependencias de Node.js:**
   ```bash
   npm install
   ```
   > Al finalizar `npm install`, el script `postinstall` definido en `package.json` ejecuta automáticamente `prisma generate`. Si desea regenerarlo manualmente más adelante, ejecute `npx prisma generate`.

---

## 3. Configuración de Variables de Entorno (`.env`)

1. **Crear el archivo `.env` a partir de la plantilla `.env.example`:**
   - **En Windows (PowerShell):**
     ```powershell
     Copy-Item .env.example .env
     ```
   - **En macOS / Linux:**
     ```bash
     cp .env.example .env
     ```

2. **Completar las variables requeridas en `.env`:**
   ```env
   # Conexión Pooler transaccional (puerto 6543 con pgbouncer=true) para consultas de la app
   DATABASE_URL="postgresql://USUARIO:PASSWORD@HOST:6543/postgres?pgbouncer=true"

   # Conexión directa (puerto 5432) requerida por Prisma CLI (db push / migrate)
   DIRECT_URL="postgresql://USUARIO:PASSWORD@HOST:5432/postgres"

   # Llave secreta para firmar cookies de sesión HMAC-SHA256 (RNF-03)
   AUTH_SECRET="tu-clave-secreta-segura"

   # Entorno de ejecución ("development" o "production")
   NODE_ENV="development"

   # URL base de la aplicación
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

   > **Seguridad:** El archivo `.gitignore` excluye `.env` y `.env*.local` del repositorio Git. Nunca suba credenciales reales a GitHub ni modifique `.env.example` con contraseñas reales.

---

## 4. Configuración de Base de Datos (Supabase o PostgreSQL Local)

### Opción A: Conexión a Supabase Cloud (Recomendada para el equipo)
1. Solicite al administrador de base de datos (GP) las cadenas `DATABASE_URL` (Transaction Pooler, puerto `6543`) y `DIRECT_URL` (Session/Direct, puerto `5432`) del proyecto Supabase.
2. Si el proyecto en Supabase **ya fue poblado**, solo necesita ejecutar:
   ```bash
   npx prisma generate
   ```
3. Si se trata de una instancia nueva de Supabase, sincronice el esquema y cargue el seed inicial:
   ```bash
   npx prisma db push
   npm run db:seed
   ```

### Opción B: Base de Datos Local con Docker (`docker-compose.yml`)
Si no cuenta con acceso a internet o desea un entorno local aislado:
1. Levante el contenedor PostgreSQL 16 incluido en la raíz:
   ```bash
   docker compose up -d
   ```
2. Configure en `.env` las credenciales definidas en `docker-compose.yml`:
   ```env
   DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/isocompass"
   DIRECT_URL="postgresql://postgres:postgrespassword@localhost:5432/isocompass"
   ```
3. Aplique el esquema y cargue los datos semilla:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

---

## 5. Verificación de Calidad, Pruebas y Compilación

Antes de iniciar o entregar el sistema, ejecute las verificaciones del pipeline de calidad:

1. **Pruebas unitarias automatizadas (motor matemático ISO 29110):**
   - En **macOS / Linux / Git Bash**:
     ```bash
     npm test
     ```
   - En **Windows PowerShell** (donde las comillas simples en el glob de `package.json` no expanden rutas):
     ```powershell
     node --test tests/compliance-calculator.test.mjs
     ```
2. **Verificación de compilación Next.js y tipado TypeScript:**
   ```bash
   npm run build
   ```
3. **Verificación de estilo / linting:**
   ```bash
   npm run lint
   ```

---

## 6. Ejecución del Sistema y Cuentas de Prueba

### Modo Desarrollo
```bash
npm run dev
```
Acceda desde el navegador a: `http://localhost:3000`

### Modo Producción Local
```bash
npm run build
npm start
```

### Credenciales Demostrativas para Evaluación (Seed RBAC)
Al ejecutar `npm run db:seed` (o mediante los usuarios de respaldo), se disponen de tres cuentas con diferentes niveles de acceso (`RNF-03`):

| Rol | Correo Electrónico | Contraseña de Prueba | Permisos en el Sistema |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@espe.edu.ec` | `Password123!` | Gestión total: usuarios, familias, normas (`M7`), evaluaciones y reportes. |
| **EVALUATOR** | `evaluador@espe.edu.ec` | `Password123!` | Calificación de listas de verificación (`M4`), evidencias y consulta de biblioteca/reportes. |
| **CONSULTANT** | `consultor@espe.edu.ec` | `Password123!` | Solo lectura de biblioteca (`M1`–`M3`), tablero (`M5`) y reportes (`M6`). |

---

## 7. Integración Continua (CI) y Despliegue en Vercel

1. **Pipeline GitHub Actions (`.github/workflows/ci.yml`):**
   Se ejecuta automáticamente en cada `push` a `main` o `develop` y en cada `Pull Request` hacia `main`. Valida `npm ci`, `npx prisma generate`, `npm test` y `npm run build`.
2. **Variables en Vercel (Producción):**
   Configure en *Project Settings → Environment Variables* las 5 claves del archivo `.env`, actualizando `NODE_ENV="production"` y `NEXT_PUBLIC_APP_URL` con el dominio asignado por Vercel.

---

## 8. Solución de Problemas Comunes

| Síntoma / Error | Causa Probable | Solución |
| :--- | :--- | :--- |
| `Error: DATABASE_URL no está configurada` | Falta el archivo `.env` en la raíz del proyecto o tiene espacios inválidos. | Verifique que `.env` exista junto a `package.json` y reinicie `npm run dev`. |
| `npx prisma db push` falla o se queda colgado en puerto `6543` | Se está usando la URL del pooler PgBouncer para operaciones DDL de Prisma. | Asegure que `DIRECT_URL` apunte al puerto `5432` y esté declarada en `prisma/schema.prisma`. |
| `npm test` muestra `ℹ tests 0` en Windows PowerShell | PowerShell pasa las comillas simples literales `'tests/**/*.test.mjs'` a `node --test`. | Ejecute `node --test tests/compliance-calculator.test.mjs` directamente. |
| Error `EPERM: operation not permitted` en Windows al correr `npm install` | Bloqueo temporal de archivo por antivirus o OneDrive durante sincronización. | Cierre procesos Node previos, pause brevemente la sincronización si aplica y vuelva a ejecutar `npm install`. |

## Revisión de entrega del 13 de diciembre de 2026

La versión de entrega es 2.0.0 en main (revisión funcional 65c4bd7). La instancia verificada está en [Vercel](https://iso-compass.vercel.app). Consulta el [manual técnico vigente en PDF](07_Manual_Tecnico_ISO_COMPASS.pdf) para instalar, ejecutar las pruebas y preparar la cuenta de demostración.
