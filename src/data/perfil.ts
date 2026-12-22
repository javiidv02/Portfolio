// Datos del perfil profesional. Edita aquí los textos de portada, «Perfil», trayectoria,
// certificaciones, capacidades y herramientas. Los hechos (puestos, fechas, títulos y
// enlaces) son los verificados en el repositorio: no inventes métricas ni clientes.
// Los documentos en PDF viven en public/documentos/ y se enlazan como "/documentos/nombre.pdf".

export const perfil = {
  nombre: "Javier Maciá Davó",
  marca: "Javier Maciá",
  rol: "Analista de medición de marketing",
  disciplinas: "Marketing Science, medición y ciencia de datos",
  ubicacion: "Elche y Madrid",
  // Propuesta de valor: qué mido, cómo lo valido y para qué sirve
  resumen:
    "Mido el impacto real de acciones, campañas e inversión. Valido los datos con experimentación e inferencia causal para crear una base sólida sobre la que planificar y decidir. Con ello se optimizan los presupuestos, se mejora la eficiencia de las acciones y se justifica la rentabilidad de las inversiones.",
  // Versión breve del resumen para móvil
  resumenCorto: "Mido el impacto real de acciones, campañas e inversión con experimentación e inferencia causal para optimizar presupuestos y justificar la rentabilidad.",
  // Fecha de la última revisión de la web
  actualizado: "2026-12-22",
  // Fecha desde la que se cuentan los años de experiencia (puede ajustarse si se incluyen las prácticas)
  experienciaDesde: "2025-11-01",
  // Imagen de perfil en public/img/ (la tarjeta social es public/og-image.png)
  foto: "/img/foto-perfil.jpg",
  enlaces: {
    linkedin: "https://www.linkedin.com/in/javier-maci%C3%A1-dav%C3%B3-228374235/",
    github: "https://github.com/javiidv02",
    email: "javiermaciadv02@gmail.com", // no se publica en la web; el envío real usa CONTACTO_PARA en el servidor
  },
};

// «Sobre mí» desarrolla la portada (perfil.resumen) con más explicación: qué hago, cómo
// lo hago, de dónde vengo y hacia dónde voy. Primera persona y frases cortas.
export const sobreMi = [
  "Soy estadístico de formación y trabajo como analista de medición de marketing en t2ó. Mido el impacto real de acciones, campañas e inversión para saber qué parte de los resultados se debe a la publicidad y qué parte habría ocurrido igualmente por la temporada, el precio, la competencia, el azar, etc.",
  "Para ello aplico Causal Impact, geo-experimentos con GeoLift y modelos de atribución. Compruebo la significancia y la robustez de los resultados, y explico tanto al equipo como a los clientes qué demuestran, qué límites tienen y qué se recomienda. Con esa base se mejora la planificación, la toma de decisiones y la eficacia de las inversiones.",
  "Ahora curso el Máster en Ciencia de Datos y me formo en Marketing Mix Modeling. Mi objetivo es crecer como marketing scientist, contribuir a la optimización presupuestaria, mejorar la eficiencia de las acciones y justificar la rentabilidad de las inversiones con evidencia estadística.",
];

// Capacidades: cada tarjeta indica con honestidad el nivel (uso profesional, en formación o proyectos)
export const capacidades = [
  {
    titulo: "Medición de marketing",
    nivel: "Uso profesional",
    texto:
      "Mido la incrementalidad con Causal Impact, GeoLift y modelos de atribución con regresión. Con ello se conoce qué aporta cada campaña a los resultados.",
  },
  {
    titulo: "Inferencia causal y experimentación",
    nivel: "Uso profesional y formación",
    texto:
      "Preparo geo-experimentos: mercados, potencia y efecto mínimo detectable. Uso diagramas causales para hacer explícitos los supuestos y dar solidez a las conclusiones.",
  },
  {
    titulo: "Marketing Mix Modeling",
    nivel: "En formación",
    texto:
      "Me formo en modelos de respuesta con adstock y saturación publicitaria. Con ellos se estudia cómo repartir mejor el presupuesto entre canales.",
  },
  {
    titulo: "Ciencia de datos e IA aplicada",
    nivel: "Prácticas y proyectos",
    texto:
      "Modelizo y automatizo con Python, R y SQL, y construyo dashboards en Power BI. Aplico optimización, clasificación e IA generativa en mis proyectos.",
  },
];

export const ahora = [
  { titulo: "Trabajo", texto: "Medición de marketing en t2ó, en formato híbrido desde Madrid." },
  { titulo: "Estudio", texto: "Máster en Ciencia de Datos en la Universitat Oberta de Catalunya (UOC)." },
  { titulo: "Interés", texto: "Marketing Mix Modeling e IA generativa aplicada al análisis." },
];

// Del más reciente al más antiguo. "fechas" puede dejarse vacío. "logo": ruta en public/img/logos/ (opcional).
export const experiencia = [
  {
    puesto: "Analista de medición de marketing",
    empresa: "t2ó",
    detalle: "Jornada completa, Madrid (híbrido)",
    logo: "/img/logos/t2o.png",
    fechas: "Nov 2025 – actualidad",
    descripcion:
      "Mido el impacto de las campañas con Causal Impact para estimar su efecto en los KPIs, la significancia estadística y la incertidumbre. Evalúo canales y soportes con modelos de atribución y preparo geo-experimentos con GeoLift (selección de mercados, potencia y efecto mínimo detectable). Comunico y presento resultados indicando sus límites y recomendaciones para optimizar las acciones y la eficacia de las inversiones.",
    documento: "",
    documentoTexto: "",
  },
  {
    puesto: "Sales Support Analyst",
    empresa: "EPS - Euro Pool System",
    detalle: "Prácticas en Alicante",
    logo: "/img/logos/eps.png",
    fechas: "Dic 2024 – May 2025 (6 meses)",
    descripcion: "Automaticé y depuré datos para generar KPIs, informes estadísticos y dashboards de seguimiento. Elaboré modelos de previsión y análisis de colas para estudiar la demanda, la capacidad operativa y los tiempos de respuesta.",
    documento: "/documentos/carta-recomendacion-euro-pool-system.pdf",
    documentoTexto: "Ver carta de recomendación (PDF)",
  },
  {
    puesto: "Analista de datos",
    empresa: "Universidad Miguel Hernández de Elche",
    detalle: "Prácticas en el Observatorio Ocupacional, Elche (presencial)",
    logo: "/img/logos/umh.png",
    fechas: "Abr 2024 – Nov 2024 (8 meses)",
    descripcion: "Depuré y analicé estadísticamente datos de inserción laboral, y elaboré informes para un estudio nacional del mercado laboral.",
    documento: "",
    documentoTexto: "",
  },
  {
    puesto: "Analista de datos",
    empresa: "GreenE",
    detalle: "Prácticas en Elche",
    logo: "/img/logos/greene.png",
    fechas: "Jun 2023 – Feb 2024 (9 meses)",
    descripcion: "Construí dashboards en Power BI y desarrollé algoritmos en Python para visualizar indicadores y analizar relaciones entre variables.",
    documento: "",
    documentoTexto: "",
  },
];

// Formación académica. documento: ruta al PDF del título (déjalo vacío hasta tenerlo).
export const formacion = [
  {
    titulo: "Máster Universitario en Ciencia de Datos",
    centro: "Universitat Oberta de Catalunya (UOC)",
    fechas: "En curso",
    documento: "",
  },
  {
    titulo: "Grado en Estadística Empresarial",
    centro: "Universidad Miguel Hernández de Elche",
    fechas: "Finalizado en 2025",
    documento: "/documentos/titulo-grado-estadistica-empresarial.pdf",
  },
];

// credencial: enlace público para verificarla (Credly, edX...). documento: PDF propio, opcional.
export const certificaciones = [
  {
    nombre: "Meta Certified Marketing Science Professional",
    emisor: "Meta",
    fechas: "Expedida en mar 2026, válida hasta mar 2028",
    credencial: "https://www.credly.com/badges/c18532e1-8165-4611-8d3d-613e118247ac",
    documento: "",
    descripcion: "Examen oficial sobre medición publicitaria: incrementalidad, pruebas A/B, Marketing Mix Modeling y atribución.",
  },
  {
    nombre: "Causal Diagrams: Draw Your Assumptions Before Your Conclusions",
    emisor: "Harvard University (HarvardX)",
    fechas: "Expedido en jun 2026",
    credencial: "https://courses.edx.org/certificates/4824fed849d2477c8992b44774a25a15",
    documento: "/documentos/certificado-harvardx-causal-diagrams.pdf",
    descripcion: "Curso sobre el uso de diagramas causales para hacer explícitos los supuestos de un análisis antes de sacar conclusiones.",
  },
  {
    nombre: "Python Machine Learning (Certificado de Formación Permanente, 3 ECTS)",
    emisor: "Universidad Miguel Hernández de Elche",
    fechas: "Expedido en jul 2024",
    credencial: "",
    documento: "",
  },
  {
    nombre: "Google Analytics 4 (GA4)",
    emisor: "Google Skillshop",
    fechas: "",
    credencial: "",
    documento: "",
  },
  {
    nombre: "Campaign Manager",
    emisor: "Google Skillshop",
    fechas: "",
    credencial: "",
    documento: "",
  },
];

// Herramientas y métodos: cada entrada enlaza a su página oficial (documentación de la entidad
// que la desarrolla o de una institución de referencia). Los idiomas quedan sin enlace.
export const herramientas: { grupo: string; items: { nombre: string; url?: string }[] }[] = [
  {
    grupo: "Métodos",
    items: [
      { nombre: "Causal Impact", url: "https://google.github.io/CausalImpact/CausalImpact.html" },
      { nombre: "GeoLift (geo-experimentos)", url: "https://facebookincubator.github.io/GeoLift/" },
      { nombre: "Atribución con regresión", url: "https://support.google.com/analytics/answer/10596866?hl=es" },
      { nombre: "Potencia y efecto mínimo detectable", url: "https://www.statsmodels.org/stable/stats.html#power-and-sample-size-calculations" },
      { nombre: "Significancia y robustez", url: "https://www.nature.com/articles/d41586-019-00857-9" },
      { nombre: "Inferencia causal", url: "https://miguelhernan.org/whatifbook" },
      { nombre: "Marketing Mix Modeling (en formación)", url: "https://developers.google.com/meridian" },
    ],
  },
  {
    grupo: "Lenguajes",
    items: [
      { nombre: "Python", url: "https://www.python.org/" },
      { nombre: "R", url: "https://www.r-project.org/" },
      { nombre: "SQL", url: "https://cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax" },
    ],
  },
  {
    grupo: "Librerías",
    items: [
      { nombre: "pandas", url: "https://pandas.pydata.org/docs/" },
      { nombre: "NumPy", url: "https://numpy.org/doc/stable/" },
      { nombre: "scikit-learn", url: "https://scikit-learn.org/stable/" },
    ],
  },
  {
    grupo: "Datos y BI",
    items: [
      { nombre: "GA4", url: "https://support.google.com/analytics/answer/10089681" },
      { nombre: "BigQuery", url: "https://cloud.google.com/bigquery/docs/introduction" },
      { nombre: "Power BI", url: "https://learn.microsoft.com/power-bi/" },
      { nombre: "DAX", url: "https://learn.microsoft.com/dax/" },
      { nombre: "Power Query", url: "https://learn.microsoft.com/power-query/" },
      { nombre: "Excel", url: "https://support.microsoft.com/excel" },
      { nombre: "Power Automate", url: "https://learn.microsoft.com/power-automate/" },
    ],
  },
  {
    grupo: "Idiomas",
    items: [{ nombre: "Español (nativo)" }, { nombre: "Valenciano (C1)" }, { nombre: "Inglés (B2 certificado, C1 en preparación)" }],
  },
];
