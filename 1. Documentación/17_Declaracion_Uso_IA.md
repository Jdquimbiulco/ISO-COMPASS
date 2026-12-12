# DECLARACIÓN DE USO DE INTELIGENCIA ARTIFICIAL
**Proyecto:** ISO-COMPASS — Sistema «ISO-Guía 29110»  
**Asignatura:** Aseguramiento de la Calidad del Software — Universidad de las Fuerzas Armadas ESPE  
**Fecha:** diciembre de 2026

---

## 1. Propósito

La guía de la actividad pide declarar el uso de herramientas de inteligencia artificial (IA). Este documento indica qué herramientas usó el equipo, en qué tareas y cómo se revisó lo que produjeron. La responsabilidad sobre el contenido entregado es del equipo.

## 2. Herramientas utilizadas

| Herramienta | Proveedor | Uso |
| :--- | :--- | :--- |
| Claude (Claude Code, extensión de VS Code) | Anthropic | Apoyo en programación, pruebas automatizadas, integración de ramas y redacción de borradores de documentación técnica. |
| *Completar si aplica* | | |

## 3. Tareas en las que se usó IA

| Tarea | Producto | Integrante responsable | Revisión humana |
| :--- | :--- | :--- | :--- |
| Integración de las ramas del equipo en la versión final | Rama `Version_Final` | Alex Cuzco | Revisión del diff, compilación y pruebas manuales por rol |
| Módulo de reportes (PDF, Excel, CSV) y descargas | `src/services/reports.service.ts`, `src/app/api/reportes/[id]/route.ts` | Alex Cuzco | Descarga y apertura de los tres formatos con datos de AndesTech |
| Pruebas automatizadas unitarias y de integración | `tests/unit/`, `tests/integration/`, `tests/helpers/` | Alex Cuzco | Revisión de cada caso frente a la guía; 74 pruebas pasan |
| Mejoras de rendimiento y de sesión | `auth.service.ts`, `evaluation.service.ts`, `schema.prisma` | Alex Cuzco | Medición de tiempos antes y después |
| Borradores de documentación técnica | Documentos 13 a 18 de esta carpeta | Alex Cuzco | Lectura completa y contraste con el código |
| *Completar por cada integrante* | | | |

## 4. Tareas hechas sin IA

* Paráfrasis de las introducciones de las 14 partes: cada responsable las redactó a partir de las fuentes oficiales y comprobó que no copiaran texto protegido.
* Decisiones de diseño, alcance y planificación (GP.1 a GP.4).
* Calificación de la evaluación demostrativa de AndesTech Solutions.

*Cada integrante debe confirmar o corregir esta sección.*

## 5. Criterios de control

1. Ningún texto generado con IA se entregó sin leerlo completo y compararlo con el código o la fuente.
2. Las citas y referencias se verificaron con las páginas oficiales de ISO (`18_Referencias_APA.md`); la IA no se usó como fuente.
3. El código sugerido se aceptó solo después de compilar (`npx tsc --noEmit`, `npm run build`) y pasar las pruebas (`npm test`).
4. No se entregaron a la herramienta contraseñas, claves de Supabase ni datos personales de terceros.

## 6. Firmas

| Integrante | Rol | Firma |
| :--- | :--- | :--- |
| Juan Quimbiulco | Gestor del Proyecto (GP) | |
| Martín Cordero | Líder Técnico (LT) | |
| Alex Cuzco | Analista y Diseñador (AN / DIS) | |
| Stiven Díaz | | |
