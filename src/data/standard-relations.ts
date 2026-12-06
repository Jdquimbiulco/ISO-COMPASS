export type StandardCategoryKey =
  | 'OVERVIEW'
  | 'FRAMEWORK'
  | 'ASSESSMENT'
  | 'SPECIFICATIONS'
  | 'GUIDELINES';

export interface DocumentGroupMeta {
  category: StandardCategoryKey;
  chapterNumber: number;
  chapterTitle: string;
  shortLabel: string;
  partRange: string;
  description: string;
  audienceSummary: string;
  accentClass: string;
  badgeClass: string;
}

export interface StandardRelationMeta {
  relatedProfiles: string[];
  relatedStandardCodes: string[];
  mainContentTopics: string[];
  apaReferences: string[];
  accessNote: string;
}

export const DOCUMENT_GROUPS: DocumentGroupMeta[] = [
  {
    category: 'OVERVIEW',
    chapterNumber: 1,
    chapterTitle: 'Capítulo 1: Visión General y Vocabulario',
    shortLabel: 'Visión y Vocabulario',
    partRange: 'Partes 1-1 y 1-2',
    description:
      'Introduce los conceptos fundamentales de las VSEs (hasta 25 personas), la estructura de la serie y la terminología común estandarizada.',
    audienceSummary: 'Todas las partes interesadas (VSEs, clientes, docentes, evaluadores)',
    accentClass: 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-200',
  },
  {
    category: 'FRAMEWORK',
    chapterNumber: 2,
    chapterTitle: 'Capítulo 2: Marco y Taxonomía de Perfiles',
    shortLabel: 'Marco y Taxonomía',
    partRange: 'Parte 2-1',
    description:
      'Establece las reglas arquitectónicas para derivar perfiles ligeros desde normas base como ISO/IEC/IEEE 12207 y 15288.',
    audienceSummary: 'Productores de normas, organismos de normalización y líderes técnicos',
    accentClass: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-200',
  },
  {
    category: 'SPECIFICATIONS',
    chapterNumber: 3,
    chapterTitle: 'Capítulo 3: Especificaciones Normativas de Perfil',
    shortLabel: 'Especificaciones',
    partRange: 'Parte 4-1',
    description:
      'Define el conjunto obligatorio («qué hacer») de requisitos de entrada, salida y proceso para declarar conformidad con los perfiles.',
    audienceSummary: 'Líderes de calidad, analistas, arquitectos y desarrolladores',
    accentClass: 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-900/50 dark:text-violet-200',
  },
  {
    category: 'GUIDELINES',
    chapterNumber: 4,
    chapterTitle: 'Capítulo 4: Guías de Gestión, Ingeniería, Ágil y Servicios',
    shortLabel: 'Guías Prácticas',
    partRange: 'Partes 5-x',
    description:
      'Explica «cómo hacerlo» paso a paso para los cuatro perfiles de software, desarrollo ágil, prestación de servicios TI e ingeniería de sistemas.',
    audienceSummary: 'Equipos de proyecto VSE (GP, LT, AN, DIS, PR, ET)',
    accentClass: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-200',
  },
  {
    category: 'ASSESSMENT',
    chapterNumber: 5,
    chapterTitle: 'Capítulo 5: Evaluación y Certificación de Conformidad',
    shortLabel: 'Evaluación y Certificación',
    partRange: 'Partes 3-1 y 3-2',
    description:
      'Orienta el diagnóstico ligero de procesos y regula las auditorías de certificación, incluyendo la enmienda 2025 de vigilancia continua.',
    audienceSummary: 'Evaluadores, consultores, auditores y organismos certificadores',
    accentClass: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/50 dark:text-amber-200',
  },
];

export const DOCUMENT_GROUP_BY_CATEGORY: Record<StandardCategoryKey, DocumentGroupMeta> =
  Object.fromEntries(DOCUMENT_GROUPS.map((g) => [g.category, g])) as Record<
    StandardCategoryKey,
    DocumentGroupMeta
  >;

export const STANDARD_RELATIONS: Record<string, StandardRelationMeta> = {
  '29110-1-1': {
    relatedProfiles: ['Entrada', 'Básico', 'Intermedio', 'Avanzado'],
    relatedStandardCodes: ['29110-1-2', '29110-2-1', '29110-5-1-2'],
    mainContentTopics: [
      'Definición y características de las Entidades Muy Pequeñas (VSE ≤ 25 personas)',
      'Beneficios de la adopción escalonada frente a normas extensas (ISO 12207 / 15288)',
      'Organización modular por audiencia (Partes 1 a 5) y taxonomía actualizada 2024',
    ],
    apaReferences: [
      'ISO/IEC. (2024a). ISO/IEC 29110-1-1:2024 Systems and software engineering — Lifecycle profiles for very small entities (VSEs) — Part 1-1: Overview. International Organization for Standardization.',
      'Laporte, C. Y., Muñoz, M., Miranda, J. M., & O’Connor, R. V. (2016). Applying Software Engineering Standards in Very Small Entities: From Startups to Grownups. IEEE Software, 35(1), 99–103.',
    ],
    accessNote: 'Documento público sin costo en el catálogo oficial ISO (Publicly Available Standards / Webstore).',
  },
  '29110-1-2': {
    relatedProfiles: ['Entrada', 'Básico', 'Intermedio', 'Avanzado', 'Servicios TI', 'Sistemas'],
    relatedStandardCodes: ['29110-1-1', '29110-2-1', '29110-4-1'],
    mainContentTopics: [
      'Glosario transversal unificado para toda la serie ISO/IEC 29110 (edición 2024)',
      'Definiciones operativas de VSE, Perfil, Producto de Trabajo, Tarea y Rol',
      'Distinción formal entre Verificación, Validación, Línea Base y Conformidad',
    ],
    apaReferences: [
      'ISO/IEC. (2024b). ISO/IEC 29110-1-2:2024 Systems and software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 1-2: Vocabulary. International Organization for Standardization.',
      'Laporte, C. Y., & O’Connor, R. V. (2016). Systems and Software Engineering Standards for Very Small Entities: Accomplishments and Overview. Computer, 49(8), 84–87.',
    ],
    accessNote: 'Norma de pago en el catálogo oficial ISO; el enlace dirige a la ficha oficial de compra y vista previa.',
  },
  '29110-2-1': {
    relatedProfiles: ['Grupo de Perfiles Genéricos (Entrada, Básico, Intermedio, Avanzado)'],
    relatedStandardCodes: ['29110-1-1', '29110-4-1', '29110-5-1-2'],
    mainContentTopics: [
      'Reglas y metodología para definir y estandarizar perfiles de ciclo de vida',
      'Taxonomía del grupo de perfiles genéricos (software y sistemas no críticos)',
      'Trazabilidad desde normas base ISO/IEC/IEEE 12207 y 15288 hacia perfiles VSE',
    ],
    apaReferences: [
      'ISO/IEC. (2015). ISO/IEC 29110-2-1:2015 Software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 2-1: Framework and taxonomy. International Organization for Standardization.',
      'Laporte, C. Y., & O’Connor, R. V. (2016). Software Engineering Standards for Very Small Entities: Implementation and Initial Results. Journal of Software: Evolution and Process.',
    ],
    accessNote: 'Norma de pago en el catálogo oficial ISO; protegida por derechos de autor ISO/IEC.',
  },
  '29110-3-1': {
    relatedProfiles: ['Entrada', 'Básico', 'Intermedio', 'Avanzado'],
    relatedStandardCodes: ['29110-3-2', '29110-4-1', '29110-5-1-2'],
    mainContentTopics: [
      'Directrices para planificar y ejecutar evaluaciones ligeras de procesos en VSEs',
      'Alineación con el marco ISO/IEC 33002 evitando burocracia excesiva',
      'Recopilación de evidencias tangibles (productos de trabajo) y análisis de brechas',
    ],
    apaReferences: [
      'ISO/IEC. (2020). ISO/IEC TR 29110-3-1:2020 Systems and software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 3-1: Process assessment guidelines. International Organization for Standardization.',
      'Laporte, C. Y., et al. (2016). Evaluation of Software Engineering Standards in VSEs. IEEE Software.',
    ],
    accessNote: 'Informe técnico disponible sin costo en el portal oficial ISO Webstore (acceso libre).',
  },
  '29110-3-2': {
    relatedProfiles: ['Básico', 'Intermedio', 'Avanzado'],
    relatedStandardCodes: ['29110-3-1', '29110-4-1', '29110-5-1-2'],
    mainContentTopics: [
      'Requisitos para organismos de certificación acreditados bajo ISO/IEC 17065',
      'Reglas de auditoría de conformidad y emisión de certificados para VSEs',
      'Enmienda 1:2025: eliminación de la recertificación obligatoria cada 3 años por vigilancia continua',
    ],
    apaReferences: [
      'ISO/IEC. (2025a). ISO/IEC 29110-3-2:2018/Amd 1:2025 Conformity certification scheme — Amendment 1. International Organization for Standardization.',
    ],
    accessNote: 'Norma de pago en el catálogo oficial ISO; enlace verificado a la ficha oficial del esquema.',
  },
  '29110-4-1': {
    relatedProfiles: ['Entrada', 'Básico', 'Intermedio', 'Avanzado'],
    relatedStandardCodes: ['29110-2-1', '29110-5-1-1', '29110-5-1-2', '29110-5-1-3', '29110-5-1-4'],
    mainContentTopics: [
      'Especificación normativa («qué hacer») del grupo de perfiles genéricos de software',
      'Entradas, salidas y productos de trabajo mandatorios por proceso',
      'Criterios mínimos de verificación y trazabilidad para declarar conformidad',
    ],
    apaReferences: [
      'ISO/IEC. (2018a). ISO/IEC 29110-4-1:2018 Systems and software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 4-1: Software engineering — Profile specifications: Generic profile group. International Organization for Standardization.',
    ],
    accessNote: 'Especificación normativa de pago en el catálogo oficial ISO.',
  },
  '29110-5-1-1': {
    relatedProfiles: ['Perfil de Entrada'],
    relatedStandardCodes: ['29110-4-1', '29110-5-1-2', '29110-1-1'],
    mainContentTopics: [
      'Guía inicial para startups y microequipos (1 a 5 personas o proyectos < 6 meses-persona)',
      'Acuerdo básico de trabajo, lista de requisitos verificables y respaldos de código',
      'Pruebas funcionales básicas y constancia de entrega al cliente',
    ],
    apaReferences: [
      'ISO/IEC. (2012). ISO/IEC TR 29110-5-1-1:2012 Software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 5-1-1: Management and engineering guide: Generic profile group: Entry profile. International Organization for Standardization.',
    ],
    accessNote: 'Guía disponible sin costo en el catálogo oficial ISO Webstore (acceso libre).',
  },
  '29110-5-1-2': {
    relatedProfiles: ['Perfil Básico'],
    relatedStandardCodes: ['29110-4-1', '29110-5-1-1', '29110-5-1-3', '29110-5-4'],
    mainContentTopics: [
      'Proceso de Gestión del Proyecto (GP.1 a GP.7): SOW, Plan, Avance, Respaldo, Control de Cambios y Cierre',
      'Proceso de Implementación de Software (IS.1 a IS.6): Inicio, Requisitos, Diseño, Construcción, Pruebas y Entrega',
      'Roles estándar (GP, LT, AN, DIS, PR, CL, ET) y estados de productos de trabajo',
    ],
    apaReferences: [
      'ISO/IEC. (2011). ISO/IEC TR 29110-5-1-2:2011 Software engineering — Lifecycle profiles for Very Small Entities (VSEs) — Part 5-1-2: Management and engineering guide: Generic profile group: Basic profile. International Organization for Standardization.',
      'Laporte, C. Y., & O’Connor, R. V. (2016). Systems and Software Engineering Standards for Very Small Entities. IEEE Computer.',
    ],
    accessNote: 'Guía de referencia disponible sin costo en el catálogo oficial ISO Webstore (acceso libre).',
  },
  '29110-5-1-3': {
    relatedProfiles: ['Perfil Intermedio'],
    relatedStandardCodes: ['29110-5-1-2', '29110-5-1-4', '29110-4-1'],
    mainContentTopics: [
      'Gestión de múltiples proyectos concurrentes y balanceo de capacidad entre equipos',
      'Aseguramiento de la calidad (QA) independiente y métricas organizacionales',
      'Gestión de proveedores externos y repositorio de lecciones aprendidas',
    ],
    apaReferences: [
      'ISO/IEC. (2017). ISO/IEC TR 29110-5-1-3:2017 Software engineering guidelines for the generic Intermediate profile. International Organization for Standardization.',
    ],
    accessNote: 'Guía disponible sin costo en el catálogo oficial ISO Webstore (acceso libre).',
  },
  '29110-5-1-4': {
    relatedProfiles: ['Perfil Avanzado'],
    relatedStandardCodes: ['29110-5-1-3', '29110-4-1', '29110-3-2'],
    mainContentTopics: [
      'Gestión estratégica del negocio, sostenibilidad y crecimiento competitivo de la VSE',
      'Reutilización sistemática de componentes, arquitectura organizacional e innovación tecnológica',
      'Mejora continua cuantitativa, desarrollo del talento y continuidad operativa',
    ],
    apaReferences: [
      'ISO/IEC. (2018b). ISO/IEC TR 29110-5-1-4:2018 Software engineering guidelines for the generic Advanced profile. International Organization for Standardization.',
      'Laporte, C. Y., Muñoz, M., & Miranda, J. M. (2016). Advancing VSE Maturity from Basic to Advanced Profile. IEEE Software.',
    ],
    accessNote: 'Guía disponible sin costo en el catálogo oficial ISO Webstore (acceso libre).',
  },
  '29110-5-3': {
    relatedProfiles: ['Servicios de TI'],
    relatedStandardCodes: ['29110-5-1-2', '29110-1-1', '29110-3-1'],
    mainContentTopics: [
      'Gobernanza y catálogo de servicios de TI adaptado a VSEs (alineado con ISO/IEC 20000)',
      'Acuerdos de Nivel de Servicio (SLA) y gestión trazable de incidencias/solicitudes',
      'Monitoreo de disponibilidad, capacidad y mantenimiento preventivo de servicios',
    ],
    apaReferences: [
      'ISO/IEC. (2018c). ISO/IEC TR 29110-5-3:2018 Service delivery guidelines. International Organization for Standardization.',
    ],
    accessNote: 'Guía disponible sin costo en el catálogo oficial ISO Webstore (acceso libre).',
  },
  '29110-5-4': {
    relatedProfiles: ['Perfil Básico', 'Desarrollo Ágil'],
    relatedStandardCodes: ['29110-5-1-2', '29110-4-1', '29110-3-1'],
    mainContentTopics: [
      'Mapeo de eventos ágiles (Sprint Planning, Daily, Review/Demo, Retrospectiva) al Perfil Básico',
      'Trazabilidad de Product Backlog, historias de usuario y Definition of Done (DoD)',
      'Integración continua (CI/CD) y pruebas automatizadas con evidencias auditables',
    ],
    apaReferences: [
      'ISO/IEC. (2025b). ISO/IEC 29110-5-4:2025 Systems and software engineering — Lifecycle profiles for very small entities (VSEs) — Part 5-4: Agile software development guidelines. International Organization for Standardization.',
    ],
    accessNote: 'Norma reciente (2025) de pago en el catálogo oficial ISO; protegida por copyright.',
  },
  '29110-5-6-1': {
    relatedProfiles: ['Ingeniería de Sistemas (Entrada y Básico)'],
    relatedStandardCodes: ['29110-5-1-1', '29110-5-1-2', '29110-2-1'],
    mainContentTopics: [
      'Adaptación de Ingeniería de Sistemas (ISO/IEC/IEEE 15288) para productos hardware + software',
      'Control de interfaces físicas y lógicas (ICD) y listas de materiales (BOM)',
      'Pruebas de integración en bancos físicos, prototipos y seguridad funcional',
    ],
    apaReferences: [
      'ISO/IEC. (2015b). ISO/IEC TR 29110-5-6-1:2015 Systems engineering — Management and engineering guide: Generic profile group: Entry profile. International Organization for Standardization.',
      'ISO/IEC. (2014). ISO/IEC TR 29110-5-6-2:2014 Systems engineering — Basic profile.',
    ],
    accessNote: 'Guía de ingeniería de sistemas disponible sin costo en el catálogo oficial ISO Webstore.',
  },
};
