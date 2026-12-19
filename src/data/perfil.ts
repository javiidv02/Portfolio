// Datos del perfil. Para cambiar textos de "Sobre mí", trayectoria o certificaciones, edita aquí.
// Los diplomas en PDF van en la carpeta public/documentos/ y se enlazan como "/documentos/nombre.pdf".

export const perfil = {
  nombre: "Javier Maciá Davó",
  rol: "Marketing Measurement Analyst",
  ubicacion: "Elche y Madrid",
  resumen:
    "Mido el impacto incremental de la publicidad con inferencia causal: análisis con Causal Impact, diseño de geo-experimentos con GeoLift y modelos de atribución. Qué parte de las ventas se debe a los anuncios y qué parte habría llegado igualmente.",
  // Versión breve del resumen para móvil
  resumenCorto: "Mido cuántas ventas consigue de verdad la publicidad, con Causal Impact y diseño de geo-experimentos.",
  // Fecha de la última revisión de la web (se muestra en «Ahora mismo»)
  actualizado: "2026-12-19",
  // Fecha desde la que se cuentan los años de experiencia (cambiar si se incluyen las prácticas)
  experienciaDesde: "2025-11-01",
  // Imágenes en public/img/. Si están vacías se muestran las iniciales y una banda azul.
  foto: "/img/foto-perfil.jpg",
  banner: "/img/banner.jpg",
  enlaces: {
    linkedin: "https://www.linkedin.com/in/javier-maci%C3%A1-dav%C3%B3-228374235/",
    github: "https://github.com/javiidv02",
    email: "javiermaciadv02@gmail.com", // el mismo que aparece en el CV
    cv: "/documentos/cv-javier-macia.pdf",
  },
};

export const sobreMi = [
  "Soy estadístico de formación y trabajo como analista de medición de marketing en t2ó. Mi día a día consiste en responder una pregunta que parece sencilla: si una marca invierte un euro más en un canal, ¿cuánto vende de más gracias a ello?",
  "Para responderla combino experimentos y modelos: incrementalidad con Causal Impact, preanálisis de geo-experimentos con GeoLift (selección de mercados, potencia y efecto mínimo detectable) y modelos de atribución basados en regresión, sabiendo qué puede demostrar cada uno y qué no. En la práctica, se trata de separar el efecto de la publicidad de todo lo demás que influye en las ventas: la temporada, el precio, la competencia o el simple azar. En paralelo me formo en Marketing Mix Modeling.",
  "Lo que más me gusta de este trabajo es traducir un modelo en una decisión clara para el cliente, con sus límites y su incertidumbre. En esta web enseño cómo trabajo, con el detalle técnico de cada proyecto.",
];

export const ahora = [
  { titulo: "Trabajo", texto: "Analista de medición de marketing en t2ó, en formato híbrido desde Madrid." },
  { titulo: "Estudio", texto: "Máster en Ciencia de Datos en la Universitat Oberta de Catalunya (UOC)." },
  { titulo: "Exploro", texto: "Marketing Mix Modeling, diseño de experimentos e IA generativa aplicada al análisis." },
];

// Del más reciente al más antiguo. "fechas" puede dejarse vacío. "logo": ruta en public/img/logos/ (opcional).
export const experiencia = [
  {
    puesto: "Marketing Measurement Analyst",
    empresa: "t2ó",
    detalle: "Jornada completa · Madrid, híbrido",
    logo: "/img/logos/t2o.png",
    fechas: "Nov 2025 – actualidad",
    descripcion:
      "Mido el efecto real de las campañas con Causal Impact, modelos de atribución con regresión y preanálisis de GeoLift (potencia y efecto mínimo detectable). Presento a clientes los resultados, sus límites y recomendaciones.",
  },
  {
    puesto: "Sales Support Analyst",
    empresa: "EPS - Euro Pool System",
    detalle: "Prácticas · Alicante",
    logo: "/img/logos/eps.png",
    fechas: "Dic 2024 – May 2025 · 6 meses",
    descripcion: "Automatización y depuración de datos para KPIs, informes y dashboards de seguimiento; modelos de previsión y análisis de colas para estudiar demanda, capacidad y tiempos de respuesta.",
  },
  {
    puesto: "Analista de datos",
    empresa: "Universidad Miguel Hernández de Elche",
    detalle: "Prácticas en el Observatorio Ocupacional · Elche, presencial",
    logo: "/img/logos/umh.png",
    fechas: "Abr 2024 – Nov 2024 · 8 meses",
    descripcion: "Depuración y análisis estadístico de datos de inserción laboral para un estudio nacional del mercado laboral.",
  },
  {
    puesto: "Analista de datos",
    empresa: "GreenE",
    detalle: "Prácticas · Elche",
    logo: "/img/logos/greene.png",
    fechas: "Jun 2023 – Feb 2024 · 9 meses",
    descripcion: "Dashboards en Power BI y algoritmos en Python para visualizar indicadores y analizar relaciones entre variables.",
  },
];

// estado: "en curso" o "finalizado". documento: ruta al PDF del diploma (déjalo vacío hasta subirlo).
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
    descripcion: "Examen oficial de Meta sobre medición publicitaria: estudios de lift y A/B tests, Marketing Mix Modeling, atribución y análisis de datos de campañas.",
  },
  {
    nombre: "Causal Diagrams: Draw Your Assumptions Before Your Conclusions",
    emisor: "Harvard University (HarvardX)",
    fechas: "Expedido en jun 2026",
    credencial: "https://courses.edx.org/certificates/4824fed849d2477c8992b44774a25a15",
    documento: "/documentos/certificado-harvardx-causal-diagrams.pdf",
  },
  {
    nombre: "Python Machine Learning (Certificado de Formación Permanente, 3 ECTS)",
    emisor: "Universidad Miguel Hernández de Elche",
    fechas: "Jul 2024",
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

// Métodos de medición, cada uno con su explicación en lenguaje sencillo
export const metodos = [
  { n: "Causal Impact", d: "Compara las ventas reales con una previsión de lo que habría pasado sin la campaña." },
  { n: "GeoLift (preanálisis)", d: "Antes de una campaña por zonas, elige ciudades de prueba y de control y comprueba si el test podrá medir el efecto." },
  { n: "Potencia y MDE", d: "El efecto mínimo que un test distingue del azar. Si la campaña rinde menos, no se verá." },
  { n: "Atribución con regresión", d: "Estima qué parte de las ventas acompaña a cada canal, descontando temporada y precio. Orienta, pero no demuestra causa." },
  { n: "Significancia y robustez", d: "Comprobar que un resultado no se debe al azar y que aguanta si cambian los supuestos." },
  { n: "Marketing Mix Modeling", d: "En formación. Estima con años de datos cuánto aporta cada canal y cuándo invertir más deja de rendir." },
];

export const herramientas = [
  { grupo: "Lenguajes", items: ["Python", "R", "SQL"] },
  { grupo: "Librerías", items: ["pandas", "NumPy", "scikit-learn"] },
  { grupo: "Datos y BI", items: ["GA4", "BigQuery", "Power BI", "DAX", "Power Query", "Excel", "Power Automate"] },
  { grupo: "Idiomas", items: ["Español (nativo)", "Valenciano (C1)", "Inglés (B2 certificado, C1 en preparación)"] },
];

// Actualizaciones de perfil y trayectoria que salen en la portada junto a los posts y proyectos.
// tipo: "perfil" (certificaciones, formación, novedades) o "trayectoria" (cambios de puesto, hitos).
// Añade las nuevas arriba del todo; el orden final se calcula por fecha.
export const actualizaciones: { fecha: string; tipo: "perfil" | "trayectoria"; titulo: string; texto: string }[] = [
  {
    fecha: "2026-06-17",
    tipo: "perfil",
    titulo: "Certificado de Harvard en diagramas causales",
    texto: "Completé «Causal Diagrams: Draw Your Assumptions Before Your Conclusions» (HarvardX), impartido por Miguel Hernán.",
  },
  {
    fecha: "2026-03-01",
    tipo: "perfil",
    titulo: "Certificación Meta Marketing Science Professional",
    texto: "Obtuve la certificación oficial de Meta en medición y experimentación publicitaria, válida hasta marzo de 2028.",
  },
  {
    fecha: "2025-11-01",
    tipo: "trayectoria",
    titulo: "Me incorporé a t2ó",
    texto: "Empecé como Marketing Measurement Analyst: incrementalidad con Causal Impact, atribución y preanálisis de GeoLift.",
  },
  {
    fecha: "2025-07-01",
    tipo: "trayectoria",
    titulo: "Me gradué en Estadística Empresarial",
    texto: "Terminé el grado en la Universidad Miguel Hernández de Elche con un TFG sobre estabilidad en optimización.",
  },
];
