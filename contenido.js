// ─────────────────────────────────────────────────────────────
//  TODO EL TEXTO DE LA WEB ESTÁ AQUÍ.
//  Para cambiar algo o añadir un proyecto, edita solo este archivo.
// ─────────────────────────────────────────────────────────────

window.CONTENIDO = {
  nombre: "Javier Maciá Davó",
  rol: "Marketing Measurement Analyst",
  lugar: "Elche y Madrid",

  // Una frase que resuma lo que haces, en lenguaje de calle.
  presentacion:
    "Me dedico a averiguar qué parte de lo que vende una marca se debe de verdad a su publicidad, y qué parte habría pasado igual.",

  enlaces: {
    linkedin: "https://www.linkedin.com/in/javier-maci%C3%A1-dav%C3%B3-228374235/",
    github: "https://github.com/javiidv02",
    email: "", // opcional: escribe tu email si quieres que aparezca un botón de contacto
  },

  sobreMi: [
    "Estudié Estadística Empresarial y después un Máster en Ciencia de Datos en la UMH. Lo que más me engancha es una pregunta muy sencilla de decir y muy difícil de responder: si dejo de hacer esto, ¿qué cambia?",
    "Hoy trabajo en t2ó midiendo el impacto real de la inversión en marketing. Construyo modelos que separan el efecto de cada canal (televisión, redes, buscadores…) del ruido de fondo: la temporada, el precio, la competencia o simplemente la suerte.",
    "Fuera del trabajo sigo trasteando con datos por curiosidad. Aquí iré dejando esos proyectos, contados para que se entiendan sin ser del gremio.",
  ],

  // Del más reciente al más antiguo.
  trayectoria: [
    {
      cuando: "Nov 2025 – hoy",
      que: "Marketing Measurement Analyst",
      donde: "t2ó · Madrid",
      detalle:
        "Marketing Mix Modeling, tests de incrementalidad e inferencia causal para entender qué inversión publicitaria funciona.",
    },
    {
      cuando: "",
      que: "Sales Support Analyst (prácticas)",
      donde: "EPS",
      detalle: "Análisis de datos comerciales para apoyar al equipo de ventas.",
    },
    {
      cuando: "",
      que: "Analista de datos (prácticas)",
      donde: "GreenE",
      detalle: "",
    },
    {
      cuando: "",
      que: "Analista de datos (prácticas)",
      donde: "Universidad Miguel Hernández",
      detalle: "",
    },
    {
      cuando: "",
      que: "Máster en Ciencia de Datos",
      donde: "Universidad Miguel Hernández",
      detalle: "",
    },
    {
      cuando: "",
      que: "Grado en Estadística Empresarial",
      donde: "Universidad Miguel Hernández",
      detalle: "",
    },
  ],

  certificaciones: [
    "Meta Certified Marketing Science Professional",
    "Causal Diagrams: Draw Your Assumptions Before Your Conclusions (Harvard)",
  ],

  intereses: [
    { tema: "Causalidad", texto: "Distinguir lo que causa algo de lo que solo coincide con ello." },
    { tema: "Medición en marketing", texto: "Saber qué euro de publicidad trabaja y cuál está de paseo." },
    { tema: "IA aplicada", texto: "Usar modelos de lenguaje para tareas útiles del día a día, como buscar en documentos propios." },
    { tema: "Contar datos", texto: "Explicar un resultado a alguien que no ha visto una fórmula en su vida." },
  ],

  herramientas: ["Python", "R", "SQL", "Power BI"],

  // ─── PROYECTOS ───────────────────────────────────────────────
  //  Copia un bloque { ... }, pégalo debajo y cambia el texto.
  //  · titulo:     nombre corto
  //  · pregunta:   la duda que querías resolver, como se la dirías a un amigo
  //  · historia:   párrafos contando qué hiciste, sin tecnicismos
  //  · aprendi:    una o dos frases con lo que te llevaste
  //  · etiquetas:  herramientas o temas
  //  · github:     enlace al repositorio con el detalle técnico
  //  · borrador:   true = no se muestra en la web (para ir escribiendo)
  proyectos: [
    {
      titulo: "Proyecto de ejemplo",
      pregunta: "¿Cómo se ve aquí un proyecto? Sustituye este bloque por uno tuyo.",
      historia: [
        "Cuenta en un par de párrafos de dónde salió la idea, qué datos usaste y qué hiciste con ellos, como si se lo explicaras a alguien de tu familia.",
        "El detalle técnico (código, modelos, métricas) va en GitHub; aquí basta con que se entienda el qué y el para qué.",
      ],
      aprendi: "Una frase con lo más interesante que descubriste.",
      etiquetas: ["Python", "Ejemplo"],
      github: "https://github.com/javiidv02/nombre-del-repo",
      borrador: false,
    },
  ],
};
