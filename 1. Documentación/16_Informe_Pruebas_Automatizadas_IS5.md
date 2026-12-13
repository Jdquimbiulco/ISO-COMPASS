# INFORME DE PRUEBAS AUTOMATIZADAS
**Código de Producto de Trabajo:** `IS-PRU-001` (Actividades IS.4 e IS.5 — ISO/IEC 29110-5-1-2)  
**Sistema:** ISO-COMPASS — Sistema «ISO-Guía 29110»  
**Versión probada:** 2.0.0, rama main, revisión funcional 65c4bd7<br>
**Fecha de repetición:** 13 de diciembre de 2026<br>
**Responsable:** Alex Cuzco (Analista y Diseñador, AN / DIS)  
**Revisión:** Martín Cordero (Líder Técnico, LT)

---

## 1. Objetivo

Este informe registra las pruebas automatizadas de la versión final de ISO-COMPASS y su resultado. Con ellas se verifica que el sistema cumple los requisitos de la Guía de Actividad (RF-01 a RF-15 y RNF-03) y la especificación `IS-SRS-001` (`15_Especificacion_Requisitos_Software_IS2.md`). También documenta la prueba manual de extremo a extremo hecha sobre el build de producción.

## 2. Entorno y forma de ejecución

| Elemento | Valor |
| :--- | :--- |
| Ejecutor | `node:test`, lanzado con `tsx --test` (lee TypeScript sin compilar) |
| Node.js | 20 o superior, suite repetida en Windows con Node.js 24.15.0 |
| Comando | `npm test` |
| Integración continua | `.github/workflows/ci.yml`: instala, genera Prisma, corre `npm test` y `npm run build` en cada push |
| Datos | Las pruebas no usan base de datos. La integración arma en memoria la evaluación demostrativa de AndesTech Solutions con `tests/helpers/andestech-fixture.ts`, que replica los dos ciclos del seed demostrativo. |

## 3. Resumen de resultados

| Indicador | Valor |
| :--- | :---: |
| Pruebas ejecutadas | **77** |
| Superadas | **77** |
| Fallidas | 0 |
| Omitidas | 0 |
| Grupos (suites) | 10 |
| Duración de esta ejecución | 8,45 s |

```
ℹ tests 77
ℹ suites 10
ℹ pass 77
ℹ fail 0
```

## 4. Casos por archivo

| Archivo | Prefijo | Casos | Qué verifica | Requisitos |
| :--- | :---: | :---: | :--- | :--- |
| `tests/unit/compliance-calculator.test.ts` | CP | 12 | Fórmula `[(C + 0,5·P) / (T − NA)] × 100`, NA, ítems sin calificar, división por cero, redondeo, tope de 100 % y regla de evidencia para «Conforme». | RF-09, RF-10 |
| `tests/unit/status-evaluator.test.ts` | EST | 13 | Límites de la Tabla 4 (0; 0,01; 39,99; 40; 79,99; 80; 99,99; 100) y casos borde. | RF-10 |
| `tests/unit/gap-analyzer.test.ts` | BR | 5 | Solo NC y P son brecha; prioridad alta o media; datos del ítem para el reporte. | RF-12 |
| `tests/unit/rbac.test.ts` | RB | 8 | Permisos de Administrador, Evaluador y Consultor; rol desconocido; hash bcrypt con sal distinta. | RF-15, RNF-03 |
| `tests/unit/catalog.test.ts` | CAT | 7 | 14 partes de la Tabla 6, al menos 5 ítems por parte, 67 tareas del Perfil Básico, introducciones con cita APA, enlaces HTTPS a iso.org, tipo de acceso y códigos únicos. | RF-01, RF-02, RF-04, RF-06 |
| `tests/unit/chapters.test.ts` | MAP | 5 | Cada parte pertenece a un capítulo, orden 1 a 5, ruta de perfiles completa y anclas válidas. | RF-01, RF-03 |
| `tests/unit/reports.test.ts` | RP | 9 | PDF válido, libro Excel de tres hojas, orden de brechas, detalle con responsable y fecha, neutralización de fórmulas, CSV con BOM y CRLF, nombre de archivo ASCII y tipos de contenido. | RF-08, RF-13 |
| `tests/integration/report-pipeline.test.ts` | INT | 6 | Evaluación AndesTech → tablero → reportes: 78,81 % y 17 brechas en la línea base; 82,79 % «Casi conforme» en el seguimiento; separación GP / IS; 67 filas de detalle; los tres formatos coinciden. | RF-09 a RF-14 |
| `tests/compliance-calculator.test.mjs` | — | 9 | Pruebas originales del equipo (Stiven Díaz) sobre la fórmula, la Tabla 4, bcrypt, RBAC y la exportación. Se conservan como regresión. | RF-09, RF-10, RF-13, RNF-03 |
| `tests/unit/access.test.ts` | ACC | 3 | Sin sesión solo la biblioteca queda abierta; tras el login solo se vuelve a rutas internas (sin redirecciones abiertas); la redirección lleva a la biblioteca con el aviso y el destino. | RF-15, RNF-03 |
| **Total** | | **77** | | |

### 4.1 Casos de integración (piloto AndesTech Solutions)

| ID | Caso | Resultado esperado | Obtenido |
| :--- | :--- | :--- | :---: |
| INT-01 | Línea base del Perfil Básico (67 ítems) | 78,81 %, «En progreso», C 42 · P 9 · NC 8 · NA 8, 17 brechas | ✔ |
| INT-02 | Ciclo de seguimiento | 82,79 %, «Casi conforme»; mejora frente a la línea base | ✔ |
| INT-03 | Cumplimiento por proceso | Porcentajes separados de GP e IS | ✔ |
| INT-04 | Detalle por ítem | 67 filas con responsable y fecha | ✔ |
| INT-05 | PDF, Excel y CSV | Los tres se generan y repiten el porcentaje del tablero | ✔ |
| INT-06 | Evaluación a medias | Los ítems sin calificar cuentan en T; estado «En inicio» | ✔ |

## 5. Prueba manual de extremo a extremo anterior

Este recorrido histórico se conserva como referencia de la versión anterior. Se compiló el sistema en modo producción (`next build` y `next start`) contra una base PostgreSQL local cargada con el seed demostrativo. Después se recorrió con los tres roles.

| Escenario | Resultado |
| :--- | :--- |
| Todas las pantallas con los tres roles y sin sesión | HTTP 200; tiempo de respuesta entre 0,02 s y 0,32 s (RNF-04) |
| Biblioteca: índice general, mapa por capítulos, 14 fichas y buscador sin tildes («agil», «certificacion», «5-1-2») | Correcto; una búsqueda sin coincidencias muestra un mensaje |
| Ficha de norma: paráfrasis con cita, tipo de acceso junto al botón, perfiles y normas vinculadas | Correcto |
| Evaluador crea organización y evaluación, califica un ítem con observación, rol y evidencia de enlace | 201 y 200; el porcentaje se recalcula (20 %, «En inicio») |
| Consultor intenta calificar · usuario sin sesión intenta calificar | 403 · 401 |
| Descarga PDF, Excel y CSV con los tres roles | 200 con el tipo de contenido correcto; el Excel trae 17 brechas y 67 filas de detalle |
| Descarga sin sesión · formato `docx` · evaluación inexistente | 401 · 400 · 404 |
| Administrador crea la familia ISO 9001 con una norma, un apartado y un ítem | Aparece en la biblioteca con su propio mapa y ficha; luego se eliminó |
| Consultor o evaluador abren `/admin` | Se les niega la gestión (403 en la API) |

## 6. Defectos encontrados y corregidos durante la verificación

| Defecto | Corrección |
| :--- | :--- |
| Un 99,995 % se redondeaba a 100 % y mostraba «Conforme» con un ítem pendiente | El estado usa el valor sin redondear; caso `CP-12` |
| Se podía llegar a «Conforme» con ítems «C» sin evidencia | La regla exige evidencia; casos `CP-11` y `EST` |
| Navegación lenta entre pestañas | Prisma `relationJoins`, sesión memorizada por petición y consultas en paralelo |
| El nombre del archivo descargado contenía `_-` | `reportFileName` normaliza los separadores; caso `RP-08` |

## 7. Conclusión

La revisión de main indicada superó 77 pruebas. En Vercel se comprobó la biblioteca pública y el acceso del Evaluador a Evaluaciones y Reportes. Se regeneraron el PDF, el Excel y el CSV con el exportador de la aplicación y los datos ficticios de AndesTech. La aceptación del cliente sigue pendiente de la firma del docente.

| Rol | Nombre | Firma | Fecha |
| :--- | :--- | :--- | :--- |
| AN / DIS | Alex Cuzco | | |
| LT | Martín Cordero | | |
| GP | Juan Quimbiulco | | |
