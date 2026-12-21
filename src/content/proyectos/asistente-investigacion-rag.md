---
titulo: "Un asistente que investiga por ti"
resumen: "Le das un tema; busca noticias y webs, prepara un informe y te deja hacerle preguntas sobre él."
fecha: 2024-06-14
etiquetas: ["Python", "IA generativa", "RAG", "Web scraping"]
tipo: "Académico"
contexto: "Proyecto de curso de Python e IA generativa (2024)"
ficha:
  - { k: "Tipo", v: "Retrieval-Augmented Generation (RAG) con ingesta automática" }
  - { k: "LLM", v: "Llama 3 70B y 8B vía Groq" }
  - { k: "Embeddings", v: "paraphrase-multilingual-MiniLM-L12-v2" }
  - { k: "Vector store", v: "ChromaDB, chunks de 700 caracteres con solape 70" }
  - { k: "Ingesta", v: "Event Registry API + scraping con Selenium (fallback)" }
  - { k: "Herramientas", v: "Python, LangChain, python-docx, Google Colab" }
visual: "rag"
borrador: false
---

## La idea

Hoy encontrar información fiable sobre un tema lleva su tiempo: demasiadas fuentes, anuncios, muros de pago y titulares que prometen más de lo que dan. Este proyecto nació como trabajo final del curso de automatización con Python IA4LEGOS (2024), con total libertad para elegir el tema. Yo quería comprobar si un ordenador podía hacer ese trabajo de investigación en un par de consultas.

## Qué hice

El asistente funciona en tres pasos:

1. **Busca la información.** Primero consulta una API de noticias. Si ahí no encuentra nada útil, abre un navegador automático, hace la búsqueda en Google y lee las páginas que aparecen.
2. **La ordena y la resume.** Un modelo de lenguaje (Llama, a través de Groq) resume, clasifica y corrige el texto, y el resultado se guarda como un documento Word con formato y un PDF.
3. **Te deja conversar con ella.** Los documentos se cargan en una base de datos especial que permite hacerles preguntas en lenguaje natural. Esta técnica se conoce como RAG.

## Detalle técnico

> El informe se parte en trozos y cada trozo se convierte en una lista de números que resume su significado. Ante una pregunta, el sistema busca los trozos con el significado más parecido y el modelo responde usando solo esos trozos.

- **Ingesta.** El módulo `eventregistry` busca hasta 10 artículos recientes sobre el tema. Si la API no devuelve nada, un navegador Chromium headless controlado con Selenium recorre los resultados de Google y extrae el texto de cada página.
- **Síntesis.** Dos «asistentes» sobre Groq. Uno con `llama3-70b-8192` selecciona y resume las noticias en un JSON (título, URL y resumen). Otro con `llama3-8b-8192` corrige la redacción, porque tiene más cuota de tokens por minuto. El informe se maqueta con python-docx y se exporta a PDF.
- **Indexación.** El PDF se trocea con `RecursiveCharacterTextSplitter` (fragmentos de 700 caracteres con 70 de solape). Los embeddings salen de `paraphrase-multilingual-MiniLM-L12-v2`, que funciona en español, y se guardan en ChromaDB.
- **Recuperación.** Por cada pregunta se recuperan los 10 fragmentos más similares (`n_results = 10`), y el LLM responde con temperatura 0,85, con la instrucción de argumentar solo a partir de ese contexto.
- **Evaluación.** No hubo una evaluación sistemática. El siguiente paso sería un conjunto de preguntas de referencia con respuestas conocidas para medir la precisión de la recuperación y la fidelidad de las respuestas, con una temperatura más baja para que sean deterministas.
- **Límite observado.** Con muchos documentos en la misma colección, la similitud semántica a veces recupera fragmentos del documento equivocado. La mejora natural sería filtrar por metadatos o añadir un paso de reordenación (reranking).

## Qué descubrí

Funciona muy bien para «chatear» con un documento concreto. Cuando se cargan muchos a la vez, la búsqueda a veces trae el documento equivocado, porque medir lo «parecido» que es un texto a una pregunta no es lo mismo que entender de qué trata. Fue mi primera experiencia práctica con este tipo de sistemas y lo que me enganchó a la IA aplicada.

## Qué aporta a Marketing Science

Automatizar la recogida y la síntesis de información es útil para vigilar a la competencia, recoger la cobertura de una campaña o preparar el contexto de un análisis. Además, entender cómo recupera información un LLM ayuda a usar estas herramientas con criterio, sin confiar a ciegas en sus respuestas.
