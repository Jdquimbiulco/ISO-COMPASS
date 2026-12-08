# INFORME FORMAL DE PRUEBAS AUTOMATIZADAS
**Código de Producto de Trabajo:** `IS-PRU-001` (Actividades IS.4 e IS.5 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Rama evaluada:** `Rediseño_Completo` (basada en `rediseño_Frontend`)  
**Fecha de ejecución:** 7 de diciembre de 2026  
**Responsable:** Alex Cuzco (Analista y Diseñador / QA — AN / DIS)  
**Resultado global:** `59 de 59 pruebas automatizadas superadas (100 %) · 0 fallos`

---

## 1. Objetivo
Comprobar que la lógica de negocio, el catálogo de normas, los datos de la evaluación demostrativa y la generación de reportes cumplen los requisitos de la SRS (`IS-SRS-001`). Además, verificar de extremo a extremo que los reportes se descargan desde la aplicación respetando la sesión y el rol del usuario.

## 2. Alcance

| Incluido | Excluido |
| :--- | :--- |
| Cálculo de cumplimiento (RF-09) y estado de aplicación (RF-10). | Pruebas de carga y estrés. |
| Análisis de brechas (RF-12). | Pruebas automatizadas de interfaz en navegador. |
| Reportes PDF, Excel y CSV (RF-13 y RF-13.1 a RF-13.6). | Compatibilidad con navegadores antiguos. |
| Permisos por rol y cifrado de contraseñas (RF-15, RNF-03). | Penetración o auditoría de seguridad externa. |
| Integridad del catálogo de las 13 normas (RF-01, RF-02, RF-04, RF-06). | |
| Integridad de la evaluación demostrativa de *AndesTech Solutions*. | |
| Descarga de reportes de extremo a extremo con base de datos real. | |

## 3. Entorno de pruebas

| Elemento | Valor |
| :--- | :--- |
| Sistema operativo | Windows 11 Home (equipo de desarrollo) · Ubuntu (GitHub Actions) |
| Node.js | 24.22.0 local · 22 en integración continua |
| Ejecutor de pruebas | `node:test` nativo, a través de `tsx` 4.23 (TypeScript y alias `@/`) |
| Librerías bajo prueba | `jspdf` 2.5.2, `jspdf-autotable` 3.8.4, `xlsx` 0.18.5, `bcryptjs` 2.4 |
| Base de datos (extremo a extremo) | PostgreSQL 16 del contenedor `iso-compass-db` (`docker-compose.yml`) |
| Comando | `npm test` → `tsx --test "tests/**/*.test.ts"` |

## 4. Estrategia y organización de las pruebas

Las pruebas importan el **código real** del proyecto (`src/core`, `src/services`). La versión anterior copiaba la lógica dentro del archivo de prueba, por lo que un error en el código no la hacía fallar. Esa prueba se reemplazó.

| Nivel | Archivo | Qué verifica | Casos |
| :--- | :--- | :--- | :---: |
| Unitaria | `tests/unit/compliance-calculator.test.ts` | Fórmula de cumplimiento, NA, ítems sin calificar, redondeo y límites. | 10 |
| Unitaria | `tests/unit/status-evaluator.test.ts` | Los cinco estados de la Tabla 4 y sus valores límite. | 12 |
| Unitaria | `tests/unit/gap-analyzer.test.ts` | Detección de brechas, tipo, prioridad y acción de mejora. | 5 |
| Unitaria | `tests/unit/rbac.test.ts` | Permisos de los tres roles y cifrado bcrypt. | 8 |
| Unitaria | `tests/unit/report-builder.test.ts` | Filas del reporte, CSV RFC 4180, BOM, inyección de fórmulas y nombre de archivo. | 8 |
| Datos | `tests/unit/catalog.test.ts` | 13 normas, enlaces oficiales, fichas completas, 67 tareas del Perfil Básico y paráfrasis con cita. | 6 |
| Datos | `tests/unit/andestech-dataset.test.ts` | Cobertura de las 67 tareas y resultado esperado de la evaluación demostrativa. | 4 |
| Integración | `tests/integration/report-pipeline.test.ts` | Evaluación → cálculo → brechas → PDF, Excel y CSV, con el mismo resultado que el tablero. | 6 |
| | | **Total** | **59** |

El fixture `tests/helpers/andestech-fixture.ts` reproduce en memoria la forma exacta que devuelve `EvaluationData.get()`. Así, las pruebas de integración recorren el mismo código que usa la aplicación sin depender de una base de datos.

## 5. Resultados

### 5.1 Resumen de la ejecución

```
ℹ tests 59
ℹ suites 10
ℹ pass 59
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 877
```

### 5.2 Detalle por caso

| ID | Caso de prueba | Requisito | Resultado |
| :--- | :--- | :---: | :---: |
| CP-01 | Ejemplo de la guía: 8 C, 3 P y 1 NC sobre 12 ítems dan 79,17 % (En progreso). | RF-09 | ✅ |
| CP-02 | Los NA se descuentan del total de ítems aplicables. | RF-09 | ✅ |
| CP-03 | Los ítems sin calificar cuentan en T y bajan el porcentaje. | RF-09 | ✅ |
| CP-04 | Un P vale la mitad de un C. | RF-09 | ✅ |
| CP-05 | Sin respuestas: 0 % y «No iniciado». | RF-09, RF-10 | ✅ |
| CP-06 | Todos los ítems NA no provocan división por cero. | RF-09 | ✅ |
| CP-07 | Redondeo a dos decimales (33,33 % y 66,67 %). | RF-09 | ✅ |
| CP-08 | Sin total explícito usa el número de respuestas como T. | RF-09 | ✅ |
| CP-09 | Conteo separado de C, P, NC y NA. | RF-09 | ✅ |
| CP-10 | El porcentaje nunca supera 100 %. | RF-09 | ✅ |
| EST (×9) | Límites 0; 0,01; 1; 39,99; 40; 79,99; 80; 99,99 y 100 %. | RF-10 | ✅ |
| EST | Sin ítems evaluados es «No iniciado» aunque llegue un porcentaje. | RF-10 | ✅ |
| EST | Porcentajes negativos se tratan como «No iniciado». | RF-10 | ✅ |
| EST | Cada estado tiene un color de insignia distinto. | RF-11 | ✅ |
| BR-01 | Solo NC y P generan brecha. | RF-12 | ✅ |
| BR-02 | Un NC es brecha total de prioridad alta, con acción por rol. | RF-12 | ✅ |
| BR-03 | Un P es brecha parcial de prioridad media. | RF-12 | ✅ |
| BR-04 | La brecha conserva los datos del ítem para el reporte. | RF-12 | ✅ |
| BR-05 | Sin calificaciones no hay brechas. | RF-12 | ✅ |
| RB-01 | El Administrador tiene control total. | RF-15 | ✅ |
| RB-02 | El Evaluador califica pero no administra. | RF-15 | ✅ |
| RB-03 | El Consultor solo lee. | RF-15 | ✅ |
| RB-04 | Un rol desconocido recibe el permiso más restrictivo. | RNF-03 | ✅ |
| RB-05 | Los tres roles pueden descargar reportes. | RF-13 | ✅ |
| RB-06 | El hash bcrypt no guarda la contraseña y se verifica. | RNF-03 | ✅ |
| RB-07 | Se rechazan contraseñas incorrectas o vacías. | RNF-03 | ✅ |
| RB-08 | El hash del seed corresponde a la contraseña documentada. | RNF-03 | ✅ |
| RP-01 | La matriz de brechas ordena primero la prioridad alta. | RF-13.2 | ✅ |
| RP-02 | El detalle marca los ítems sin calificar. | RF-13.3 | ✅ |
| RP-03 | El resumen incluye organización, evaluador, porcentaje y estado. | RF-13 | ✅ |
| RP-04 | El CSV empieza con BOM UTF-8 y usa CRLF. | RF-13.4 | ✅ |
| RP-05 | El CSV escapa comas, comillas y saltos de línea. | RF-13.4 | ✅ |
| RP-06 | Las celdas con `=`, `+`, `-` o `@` se neutralizan. | RF-13.5 | ✅ |
| RP-07 | El CSV de brechas contiene encabezados y todas las brechas. | RF-13 | ✅ |
| RP-08 | El nombre del archivo es ASCII y sin caracteres peligrosos. | RF-13.6 | ✅ |
| CAT-01 | El catálogo contiene las 13 normas, sin duplicados. | RF-01 | ✅ |
| CAT-02 | Cada norma enlaza a una ficha oficial distinta en iso.org. | RF-04 | ✅ |
| CAT-03 | Cada ficha está completa y su tipo de acceso es válido. | RF-02, RF-04 | ✅ |
| CAT-04 | Los ítems son únicos por norma y tienen rol y producto esperado. | RF-06 | ✅ |
| CAT-05 | El Perfil Básico tiene las 67 tareas de GP.1–GP.4 e IS.1–IS.6. | RF-06 | ✅ |
| CAT-06 | Las normas 4-1, 5-1-3, 5-3 y 5-6-1/2 tienen paráfrasis extensa con cita APA. | RF-02 | ✅ |
| AND-01 | La evaluación demostrativa califica las 67 tareas, una vez cada una. | RF-07 | ✅ |
| AND-02 | Solo usa C, P, NC o NA y explica cada calificación. | RF-07, RF-08 | ✅ |
| AND-03 | Las evidencias son enlaces a un dominio reservado de ejemplo. | RF-08 | ✅ |
| AND-04 | El resultado esperado es 78,91 % (En progreso). | RF-09, RF-10 | ✅ |
| INT-01 | El tablero y el reporte calculan el mismo resultado. | RF-09, RF-11 | ✅ |
| INT-02 | El reporte lista 20 brechas: 7 de prioridad alta y 13 de prioridad media. | RF-12 | ✅ |
| INT-03 | Se genera un PDF válido de varias páginas. | RF-13.1, RF-13.2 | ✅ |
| INT-04 | Se genera un Excel con tres hojas: resumen, brechas (20) y detalle (67). | RF-13.3 | ✅ |
| INT-05 | Se genera el CSV con las 20 brechas. | RF-13.4 | ✅ |
| INT-06 | Una evaluación parcial reporta 3,03 % (En inicio) y 63 ítems sin calificar. | RF-09, RF-13 | ✅ |

### 5.3 Prueba de extremo a extremo con base de datos real

Se creó el esquema en el PostgreSQL local (`npx prisma db push`), se ejecutó el seed dos veces y se levantó la aplicación para descargar reportes con cuentas reales. La configuración de `.env` (Supabase) no se modificó: la conexión local se pasó solo como variable de entorno de cada comando.

| Paso | Resultado esperado | Resultado obtenido |
| :--- | :--- | :---: |
| Seed (primera ejecución) | 67 respuestas; 78,91 % (En progreso) | ✅ |
| Seed (segunda ejecución) | Sin duplicados: 67 respuestas y 7 evidencias | ✅ |
| Inicio de sesión del Evaluador y del Consultor | HTTP 200 | ✅ |
| `GET /api/reportes/{id}?formato=pdf` | 200, `application/pdf`, archivo que empieza con `%PDF-` | ✅ |
| `GET /api/reportes/{id}?formato=xlsx` | 200, tipo de hoja de cálculo, archivo ZIP (`PK`) | ✅ |
| `GET /api/reportes/{id}?formato=csv` | 200, `text/csv; charset=utf-8` | ✅ |
| Descarga sin sesión | 401 | ✅ |
| Formato no admitido (`?formato=exe`) | 400 | ✅ |
| Evaluación inexistente | 404 | ✅ |
| El Consultor descarga el PDF | 200 (solo lectura permitida) | ✅ |
| Páginas `/reportes`, `/tablero` y `/evaluaciones` | 200, con 78,91 % y botón «Descargar reporte» | ✅ |

## 6. Defectos encontrados durante las pruebas

| N.º | Descripción | Severidad | Estado |
| :---: | :--- | :---: | :--- |
| D-01 | La prueba anterior (`compliance-calculator.test.mjs`) duplicaba la lógica en lugar de importarla: no detectaba errores en el código real. | Alta | Corregido: reemplazada por pruebas que importan `src/core`. |
| D-02 | El script `node --test` de Node 20 no expandía los patrones de archivos en GitHub Actions. | Media | Corregido: `tsx --test` con patrón entre comillas y Node 22 en CI. |
| D-03 | En el PDF, una fila de la matriz de brechas se partía entre dos páginas (inspección visual). | Baja | Corregido: `rowPageBreak: 'avoid'`. |
| D-04 | El signo «−» (U+2212) no existe en la fuente estándar del PDF. | Baja | Corregido: se usa «-». |
| D-05 | INT-06 esperaba 3,13 %; el cálculo correcto es 2 / 66 = 3,03 %. El defecto estaba en la prueba, no en el código. | Baja | Corregido en la prueba. |

## 7. Cobertura de requisitos y limitaciones

| Requisito | Cobertura |
| :--- | :--- |
| RF-09, RF-10, RF-12, RF-13, RF-15, RNF-03 | Automatizada (unitaria e integración). |
| RF-02, RF-04, RF-06 | Automatizada sobre los datos del catálogo; los enlaces oficiales se verificaron además en iso.org. |
| RF-07, RF-08, RF-11, RF-14 | Integración automatizada y verificación manual en la aplicación. |
| RNF-01, RNF-04, RNF-07 | Verificación manual (manual de usuario). |
| **RF-01 (agrupación por tipo) y RF-03 (mapa)** | **Pendiente en esta rama.** El buscador, la agrupación por capítulos y el mapa interactivo existen en `main` (trabajo del Líder Técnico), pero no se integraron en `Rediseño_Completo`, que solo tomó los documentos de `main`. |

**Limitaciones:**
* La prueba de extremo a extremo se ejecutó con la base local de Docker, porque el proyecto de Supabase configurado en `.env` no respondía el 7 de diciembre de 2026 (error `tenant/user not found`). Hay que repetirla cuando la base del equipo esté disponible.
* `npm run build` no se ejecutó en el equipo local porque había otro servidor de desarrollo usando la misma carpeta `.next`. La verificación de tipos (`npx tsc --noEmit`) terminó sin errores, y la compilación se ejecuta en la integración continua.

## 8. Cómo reproducir

```bash
npm install
npm test                       # 59 pruebas unitarias y de integración

# Extremo a extremo con la base local (opcional)
docker compose up -d
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/isocompass \
DIRECT_URL=postgresql://postgres:postgrespassword@localhost:5432/isocompass \
  sh -c "npx prisma db push && npm run db:seed && npm run dev"
```

## 9. Conclusión
Las 59 pruebas automatizadas se superaron. El cálculo de cumplimiento y de estado coincide con la Tabla 4 de la guía en todos los valores límite, y los reportes PDF, Excel y CSV se generan con los mismos resultados que el tablero. La descarga respeta la sesión y el rol.

La evaluación demostrativa de *AndesTech Solutions* da **78,91 % (En progreso)**, con 20 brechas, 7 de ellas de prioridad alta. Para cerrar la integración falta incorporar en esta rama la biblioteca agrupada y el mapa interactivo de `main` (RF-01 y RF-03).

| Rol | Nombre | Firma / Conformidad | Fecha |
| :--- | :--- | :--- | :--- |
| Analista y Diseñador / QA (AN / DIS) | Alex Cuzco | Ejecutó y documentó las pruebas | 7 de diciembre de 2026 |
| Líder Técnico (LT) | Martín Cordero | *Espacio para revisión* | |
| Gestor del Proyecto (GP) | Juan Quimbiulco | *Espacio para revisión* | |
