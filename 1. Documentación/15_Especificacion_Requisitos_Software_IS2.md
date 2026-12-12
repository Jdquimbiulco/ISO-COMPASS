# ESPECIFICACIÓN DE REQUISITOS DE SOFTWARE (SRS)
**Código de Producto de Trabajo:** `IS-SRS-001` (Actividad IS.2 — ISO/IEC 29110-5-1-2)  
**Sistema:** **ISO-COMPASS** — Sistema «ISO-Guía 29110»  
**Estado:** `[VERIFICADA POR EL EQUIPO — PENDIENTE DE FIRMA DE VALIDACIÓN DEL CLIENTE]`  
**Versión:** 1.1 (Diciembre 2026)  
**Responsable:** Alex Cuzco (Analista y Diseñador — AN / DIS)  
**Estructura de referencia:** ISO/IEC/IEEE 29148:2018 (especificación de requisitos de software)  
**Fuente de los requisitos:** Guía de Actividad Proyecto Final Parcial 2 (Tablas 1 a 6), Enunciado del Trabajo `GP-ENU-001`

---

## 1. Introducción

### 1.1 Propósito
Este documento especifica los requisitos funcionales y no funcionales de ISO-COMPASS. Sirve como acuerdo entre el equipo y el cliente sobre qué debe hacer el sistema, y como base para el diseño (IS.3), la construcción (IS.4) y las pruebas (IS.5). Cada requisito tiene un criterio de aceptación verificable y la prueba o inspección que lo comprueba.

### 1.2 Alcance del producto
ISO-COMPASS es una aplicación web que funciona como biblioteca digital de la familia ISO/IEC 29110 y como herramienta de autoevaluación para entidades muy pequeñas (VSE, hasta 25 personas). Permite:

* Consultar las 14 partes de la familia, con fichas redactadas mediante paráfrasis propia y enlaces a las fuentes oficiales.
* Evaluar a una organización con listas de verificación por norma, registrando calificación, evidencias, responsables y observaciones.
* Calcular el porcentaje de cumplimiento y el estado de aplicación, y presentarlos en un tablero con gráficos y brechas.
* Exportar reportes formales en PDF, Excel y CSV.
* Administrar normas, ítems y usuarios con control de acceso por rol.

Queda **fuera del alcance**: almacenar o redistribuir copias de normas de pago, emitir dictámenes de certificación y evaluar normas de otras familias (aunque el modelo de datos lo permite, no se carga su contenido).

### 1.3 Definiciones y abreviaturas

| Término | Definición |
| :--- | :--- |
| **VSE** | Entidad muy pequeña: empresa, departamento o proyecto con hasta 25 personas. |
| **C / P / NC / NA** | Calificaciones de un ítem: Cumple, Cumple parcialmente, No cumple, No aplica. |
| **T** | Total de ítems de la norma evaluada. |
| **Brecha** | Ítem calificado como NC (brecha total, prioridad alta) o P (brecha parcial, prioridad media). |
| **GP / IS** | Procesos del Perfil Básico: Gestión del Proyecto e Implementación de Software. |
| **RBAC** | Control de acceso basado en roles (Administrador, Evaluador, Consultor). |
| **RF / RNF** | Requisito funcional / Requisito no funcional. |

### 1.4 Referencias
* Guía de Actividad Proyecto Final Parcial 2, Universidad de las Fuerzas Armadas ESPE (noviembre de 2026).
* `GP-ENU-001` Enunciado del Trabajo y `GP-PLAN-002` Plan del Proyecto.
* `IS-MTR-002` Matriz de Trazabilidad Técnica y `IS-PRU-001` Informe Formal de Pruebas Automatizadas.
* ISO/IEC. (2011). *ISO/IEC TR 29110-5-1-2:2011. Software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 5-1-2: Management and engineering guide: Generic profile group: Basic profile*. https://www.iso.org/standard/51153.html

---

## 2. Descripción general

### 2.1 Perspectiva del producto
Sistema web independiente construido con Next.js 14 (App Router) y TypeScript, con arquitectura en tres capas: presentación (`src/app`, `src/components`), negocio (`src/core`, `src/services`) y datos (`prisma/`, `src/lib`). La persistencia usa PostgreSQL mediante Prisma ORM. El contenido de las normas se mantiene en `prisma/seed-data/iso-29110-standards.json`, de modo que el docente puede revisarlo y corregirlo sin recompilar.

### 2.2 Clases de usuario

| Rol | Descripción | Permisos |
| :--- | :--- | :--- |
| **Administrador** | Gestor del contenido y de las cuentas. | Todo: usuarios, familias, normas, apartados, ítems, evaluaciones y reportes. |
| **Evaluador** | Profesional que califica a una organización. | Crear evaluaciones, calificar ítems, adjuntar evidencias, ver tablero y descargar reportes de **sus** evaluaciones. |
| **Consultor** | Auditor o interesado en revisar resultados. | Solo lectura: biblioteca, fichas, evaluaciones, tablero y reportes. |
| **Visitante** | Usuario sin sesión. | Portada, biblioteca y fichas técnicas. |

### 2.3 Restricciones
* **Derechos de autor:** no se almacenan ni redistribuyen documentos de pago; el botón de descarga enlaza a la ficha oficial de ISO o a la copia gratuita cuando ISO la ofrece.
* **Integridad académica:** toda la información de las normas es paráfrasis propia con cita APA 7.
* **Tecnología:** aplicación web versionada en GitHub, con README y manual técnico.
* **Evidencias:** los archivos adjuntos se limitan a 1 MB por evidencia.

### 2.4 Supuestos y dependencias
* El servidor dispone de PostgreSQL accesible mediante `DATABASE_URL` y `DIRECT_URL` (Supabase en producción o el contenedor de `docker-compose.yml` en local).
* Los usuarios usan un navegador moderno (Chrome, Edge o Firefox actualizados).
* La fórmula y los rangos de estado son una convención académica (Guía, Tabla 4) y no sustituyen el dictamen de un organismo certificador.

---

## 3. Requisitos funcionales

Prioridad según la Guía (Tabla 2). La columna **Verificación** remite a los casos del Informe de Pruebas (`IS-PRU-001`) o a la inspección realizada.

| Código | Requisito | Prioridad | Criterio de aceptación | Módulo | Verificación |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **RF-01** | Listar todas las partes de la familia agrupadas por tipo de documento. | Alta | La biblioteca muestra las 14 partes de la Tabla 6 agrupadas en visión general, marco, especificaciones, guías y evaluación, con índice y buscador. | M1 | `CAT-01`, `MAP-01` a `MAP-05`; inspección de `/biblioteca`. |
| **RF-02** | Mostrar para cada parte una introducción con paráfrasis propia y las fuentes consultadas. | Alta | Cada ficha presenta propósito, audiencia e introducción propia con cita APA 7. | M2 | `CAT-04`, `CAT-06`; revisión anti-plagio por responsable de cada norma; referencias en `18_Referencias_APA.md`. |
| **RF-03** | Mostrar el mapa gráfico de la familia y navegar desde él a cada ficha. | Media | Cada nodo del mapa abre la ficha `/normas/[código]`; hay vista por capítulos y ruta de perfiles. | M1 | `MAP-01` a `MAP-05`; inspección manual. |
| **RF-04** | Incluir en cada ficha un botón para descargar o consultar el documento oficial. | Alta | El botón enlaza a `https://www.iso.org/standard/…` e indica si el acceso es gratuito, de pago o institucional. | M3 | `CAT-05`, `CAT-06`; los 17 enlaces de iso.org se verificaron a mano. |
| **RF-05** | Registrar organizaciones con nombre, tamaño del equipo y perfil objetivo. | Alta | El formulario de nueva evaluación crea la organización; el tamaño admite de 1 a 25 personas. | M4 | Validación `zod` en `/api/evaluaciones`; inspección manual. |
| **RF-06** | Presentar la lista de verificación de cada parte organizada por proceso, actividad y tarea. | Alta | El Perfil Básico muestra GP.1–GP.4 e IS.1–IS.6 con sus 67 tareas; las demás normas tienen al menos 5 ítems. | M4 | `CAT-02`, `CAT-03`, `CAT-07`. |
| **RF-07** | Marcar cada ítem como C, P, NC o NA. | Alta | Al pulsar una calificación se guarda y aparece «Guardado». | M4 | Prueba de extremo a extremo (sección 5 del Informe): evaluador 200, consultor 403, sin sesión 401. |
| **RF-08** | Adjuntar evidencias (archivo o enlace) y registrar observaciones, responsable y fecha. | Media | Se aceptan enlaces `http(s)://` y archivos de hasta 1 MB; el ítem muestra la fecha del último registro. | M4 | `RP-04`, `INT-04`; validación del servidor (413 al superar 1 MB). |
| **RF-09** | Calcular el porcentaje de cumplimiento por norma, proceso y organización. | Alta | Cumplimiento = [(C + 0,5·P) / (T − NA)] × 100, redondeado a dos decimales. | M5 | `CP-01` a `CP-12`, `INT-01`, `INT-03`, `INT-06`. |
| **RF-10** | Asignar el estado de aplicación según la Tabla 4. | Alta | 0 % No iniciado; 1–39 % En inicio; 40–79 % En progreso; 80–99,99 % Casi conforme; 100 % Conforme (solo si todo «C» tiene evidencia). | M5 | `EST` (13 casos) y `CP-11`, `CP-12`. |
| **RF-11** | Mostrar un tablero con indicadores y gráficos del avance. | Alta | El tablero muestra porcentaje, estado, ítems evaluados, gráfico de dona y comparativa GP vs IS. | M5 | `INT-01`, `INT-05`; inspección de `/tablero`. |
| **RF-12** | Listar las brechas con su acción de mejora. | Media | Cada ítem NC o P aparece con prioridad (alta o media) y una acción recomendada. | M5 | `BR-01` a `BR-05`, `RP-03`, `INT-01`. |
| **RF-13** | Exportar reportes de estado a PDF o a hoja de cálculo. | Media | Desde `/reportes` se descargan PDF con membrete ESPE, Excel (3 hojas) y CSV con fecha y evaluador responsable. | M6 | `RP-01` a `RP-09`, `INT-04`, `INT-05`; prueba de extremo a extremo. |
| **RF-14** | Guardar el historial de evaluaciones para comparar el avance. | Media | Cada evaluación conserva su fecha; tablero y reportes permiten elegir entre las evaluaciones anteriores. | M5 / M6 | `INT-02`; inspección de `/tablero` y `/reportes` con dos ciclos de AndesTech. |
| **RF-15** | Administrar normas, apartados, ítems y usuarios con control de acceso por rol. | Media | Solo el Administrador accede a `/admin`; el Consultor no puede calificar. Se pueden añadir familias nuevas sin tocar código. | M7 | `RB-01` a `RB-08`; prueba manual con la familia ISO 9001. |

### 3.1 Requisitos derivados del módulo M6 (reportes)

| Código | Requisito | Criterio de aceptación |
| :--- | :--- | :--- |
| **RF-13.1** | El PDF incluye membrete institucional de la ESPE en todas las páginas. | Encabezado con el nombre de la universidad y del sistema; pie con fecha de generación y número de página. |
| **RF-13.2** | El PDF incluye los datos de la evaluación, el resultado global y la matriz de brechas. | Las brechas de prioridad alta van primero (`RP-03`). |
| **RF-13.3** | El Excel contiene las hojas «Resumen», «Matriz de brechas» y «Detalle por ítem». | Las hojas tienen filtros automáticos y anchos de columna legibles. |
| **RF-13.4** | El CSV abre correctamente en Excel con tildes y ñ. | El archivo empieza con BOM UTF-8, usa CRLF y escapa comas y comillas (RFC 4180). |
| **RF-13.5** | Las exportaciones no permiten inyección de fórmulas. | Toda celda que empiece con `=`, `+`, `-` o `@` se antepone con un apóstrofo. |
| **RF-13.6** | La descarga respeta la sesión y el rol. | Sin sesión responde 401; con formato inválido, 400; con una evaluación ajena o inexistente, 404. |

---

## 4. Requisitos no funcionales

| Código | Atributo | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **RNF-01** | Usabilidad | Un usuario nuevo marca un ítem en menos de tres clics desde la ficha de la norma. | Manual de usuario: recorrido verificado en dos clics. |
| **RNF-02** | Persistencia | Las evaluaciones se conservan al cerrar y volver a abrir el sistema. | PostgreSQL con Prisma; seed idempotente comprobado en dos ejecuciones. |
| **RNF-03** | Seguridad | Acceso con contraseña cifrada; los roles limitan quién edita y quién consulta. | `RB-01` a `RB-08` (bcrypt, factor de costo 10). |
| **RNF-04** | Rendimiento | La ficha de una norma y su lista de verificación cargan en menos de 2 s en un equipo de laboratorio. | Medición en build de producción: 0,02–0,32 s por pantalla. |
| **RNF-05** | Mantenibilidad | Código versionado en Git, con README, instrucciones y comentarios en los módulos principales. | Repositorio en GitHub; integración continua en `.github/workflows/ci.yml`. |
| **RNF-06** | Portabilidad | El sistema se instala en un equipo distinto siguiendo el manual técnico. | `07_Manual_Tecnico_ISO_COMPASS.pdf` y `README.md`; base local con `docker-compose.yml`. |
| **RNF-07** | Accesibilidad | Contraste legible, textos alternativos y navegación básica con teclado. | Inspección manual; iconos decorativos con `aria-hidden`, navegación con `aria-current`. |

---

## 5. Reglas de negocio

| Código | Regla |
| :--- | :--- |
| **RN-01** | Cumplimiento (%) = [(C + 0,5 × P) / (T − NA)] × 100. Los ítems sin calificar cuentan en T. |
| **RN-02** | Si T − NA = 0 o no hay respuestas, el cumplimiento es 0 % y el estado es «No iniciado». |
| **RN-03** | El porcentaje se redondea a dos decimales y se limita al rango de 0 a 100. |
| **RN-04** | Un ítem NC genera una brecha total de prioridad alta; un ítem P, una brecha parcial de prioridad media. |
| **RN-05** | El cumplimiento de la organización combina la última evaluación disponible de cada norma. |
| **RN-06** | El Evaluador solo ve y modifica sus propias evaluaciones; el Administrador y el Consultor ven todas. |
| **RN-07** | Una organización evaluada no puede tener más de 25 personas. |

---

## 6. Requisitos de datos

El modelo implementado en `prisma/schema.prisma` cubre las entidades mínimas de la Guía (Tabla 5) y las amplía con fechas de auditoría (`createdAt` y `updatedAt`).

| Entidad | Atributos principales | Relación |
| :--- | :--- | :--- |
| `Family` | código, nombre, descripción | 1 a N con `Standard` (permite incorporar ISO 9001 o ISO/IEC 25010). |
| `Standard` | código, título, edición, categoría, audiencia, propósito, introducción, enlace oficial, tipo de acceso | 1 a N con `Section` y `Evaluation`. |
| `Section` | código (GP.1), nombre, orden | 1 a N con `ChecklistItem`. |
| `ChecklistItem` | código (GP.1.1), enunciado, producto esperado, rol | 1 a N con `EvaluationResponse`. |
| `Organization` | nombre, tamaño del equipo, perfil objetivo | 1 a N con `Evaluation`. |
| `Evaluation` | fecha, evaluador, norma, porcentaje, estado | Une organización y norma; 1 a N con `EvaluationResponse`. |
| `EvaluationResponse` | valor (C, P, NC, NA), observación, responsable, fecha | Única por evaluación e ítem; 1 a N con `Evidence`. |
| `Evidence` | tipo (archivo o enlace), ruta, título | Pertenece a una respuesta. |
| `User` | nombre, correo, rol, contraseña cifrada | Realiza evaluaciones. |

---

## 7. Interfaces externas

| Interfaz | Descripción |
| :--- | :--- |
| **Usuario** | Interfaz web adaptable con el diseño rojo y blanco del rediseño; modo claro y oscuro. |
| `POST /api/auth` | Inicio y cierre de sesión con cookie firmada (HMAC-SHA256). |
| `POST /api/evaluaciones` | Crea evaluaciones (JSON) o guarda la respuesta de un ítem con su evidencia (`multipart/form-data`). |
| `GET /api/evaluaciones/evidencias/{id}` | Descarga o redirige a una evidencia respetando la visibilidad por rol. |
| `GET /api/reportes/{id}?formato=pdf\|xlsx\|csv` | Descarga el reporte de una evaluación. |
| **ISO.org** | Enlaces de solo lectura a las fichas oficiales de cada norma. |

---

## 8. Verificación y validación de la especificación (IS.2.3 e IS.2.4)

### 8.1 Verificación interna (IS.2.3)

| Criterio revisado | Resultado |
| :--- | :--- |
| Cada requisito de la Guía (Tablas 1 a 4) tiene un requisito equivalente en esta SRS. | Conforme: RF-01 a RF-15 y RNF-01 a RNF-07. |
| Cada requisito tiene un criterio de aceptación comprobable. | Conforme. |
| No hay requisitos contradictorios entre la SRS, el Enunciado y el Plan. | Conforme. |
| Cada requisito está trazado a código y a pruebas. | Conforme: ver `IS-MTR-002` e `IS-PRU-001`. |
| Los requisitos derivados de M6 (RF-13.1 a RF-13.6) cuentan con pruebas automatizadas. | Conforme: `RP-*` e `INT-*`. |

### 8.2 Validación con el cliente (IS.2.4)

La validación consiste en que el cliente revise esta especificación, la demostración del sistema y el reporte de la evaluación demostrativa de *AndesTech Solutions* generado por el propio sistema.

| Rol | Nombre | Conformidad | Fecha |
| :--- | :--- | :--- | :--- |
| Analista y Diseñador (AN / DIS) | Alex Cuzco | Elaboró y verificó la especificación | Diciembre 2026 |
| Gestor del Proyecto (GP) | Juan Quimbiulco | *Espacio para revisión* | |
| Líder Técnico (LT) | Martín Cordero | *Espacio para revisión* | |
| Cliente / Docente (CL) | Ing. Diego Gamboa Mgtr. | *Espacio para validación* | |

---

## 9. Historial de versiones

| Versión | Fecha | Cambio | Autor |
| :---: | :--- | :--- | :--- |
| 1.0 | Noviembre 2026 | Requisitos iniciales derivados de la Guía de Actividad. | Alex Cuzco |
| 1.1 | Diciembre 2026 | Requisitos derivados de M6 (RF-13.1 a RF-13.6), reglas de negocio y trazabilidad con las pruebas automatizadas. | Alex Cuzco |
| 1.2 | Diciembre 2026 | Ajuste a la versión final: 14 partes, regla de evidencia para «Conforme», mapa por capítulos e IDs de prueba actuales. | Alex Cuzco |
