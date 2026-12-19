// Datos del perfil. Para cambiar textos de "Sobre mí", trayectoria o certificaciones, edita aquí.
// Los diplomas en PDF van en la carpeta public/documentos/ y se enlazan como "/documentos/nombre.pdf".

export const perfil = {
  nombre: "Javier Maciá Davó",
  rol: "Marketing Measurement Analyst",
  ubicacion: "Elche y Madrid",
  resumen:
    "Analista de datos especializado en medir el impacto real del marketing: qué parte de las ventas se debe a la publicidad y qué parte habría llegado igualmente.",
  // Versión breve del resumen para móvil
  resumenCorto: "Mido qué parte de las ventas se debe de verdad a la publicidad.",
  // Fecha desde la que se cuentan los años de experiencia (cambiar si se incluyen las prácticas)
  experienciaDesde: "2025-11-01",
  // Imágenes en public/img/. Si están vacías se muestran las iniciales y una banda azul.
  foto: "/img/foto-perfil.jpg",
  banner: "/img/banner.jpg",
  enlaces: {
    linkedin: "https://www.linkedin.com/in/javier-maci%C3%A1-dav%C3%B3-228374235/",
    github: "https://github.com/javiidv02",
    email: "", // opcional
    cv: "/documentos/cv-javier-macia.pdf",
  },
};

export const sobreMi = [
  "Soy estadístico de formación y trabajo como analista de medición de marketing en t2ó. Mi día a día consiste en responder una pregunta que parece sencilla: si una marca invierte un euro más en un canal, ¿cuánto vende de más gracias a ello?",
  "Para responderla utilizo Marketing Mix Modeling, experimentos de incrementalidad e inferencia causal. En la práctica, se trata de separar el efecto de la publicidad de todo lo demás que influye en las ventas: la temporada, el precio, la competencia o el simple azar.",
  "Lo que más me gusta de este trabajo es traducir un modelo en una decisión clara. En esta web comparto mi trayectoria, algunos proyectos personales y notas sobre los temas que me interesan, explicados para que se entiendan sin necesidad de ser del sector.",
];

export const ahora = [
  { titulo: "Trabajo", texto: "Analista de medición de marketing en t2ó, en formato híbrido desde Madrid." },
  { titulo: "Estudio", texto: "Máster en Ciencia de Datos en la Universitat Oberta de Catalunya (UOC)." },
  { titulo: "Exploro", texto: "Inferencia causal aplicada al marketing y usos prácticos de la IA generativa." },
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
];

export const herramientas = [
  { grupo: "Lenguajes", items: ["Python", "R", "SQL"] },
  { grupo: "Métodos", items: ["Marketing Mix Modeling", "Tests de incrementalidad", "Inferencia causal"] },
  { grupo: "Visualización", items: ["Power BI"] },
];

// Actualizaciones de perfil y trayectoria que salen en la portada junto a los posts y proyectos.
// tipo: "perfil" (certificaciones, formación, novedades) o "trayectoria" (cambios de puesto, hitos).
// Añade las nuevas arriba del todo; el orden final se calcula por fecha.
export const actualizaciones: { fecha: string; tipo: "perfil" | "trayectoria"; titulo: string; texto: string }[] = [
  {
    fecha: "2026-12-19",
    tipo: "perfil",
    titulo: "Estrené esta web",
    texto: "Un sitio donde reunir mi trayectoria, proyectos personales e ideas sobre medición y datos.",
  },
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
    texto: "Empecé como Marketing Measurement Analyst, trabajando en MMM, incrementalidad e inferencia causal.",
  },
  {
    fecha: "2025-07-01",
    tipo: "trayectoria",
    titulo: "Me gradué en Estadística Empresarial",
    texto: "Terminé el grado en la Universidad Miguel Hernández de Elche con un TFG sobre estabilidad en optimización.",
  },
];
