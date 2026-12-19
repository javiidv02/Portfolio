---
titulo: "Un asistente que investiga por ti"
resumen: "Le pides un tema y en segundos busca información en noticias y webs, te prepara un informe y te deja hacerle preguntas sobre él."
fecha: 2024-06-14
etiquetas: ["Python", "IA generativa", "RAG", "Web scraping"]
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

## Qué descubrí

Funciona muy bien para "chatear" con un documento concreto. Cuando se cargan muchos a la vez, la búsqueda a veces trae el documento equivocado, porque medir lo "parecido" que es un texto a una pregunta no es lo mismo que entender de qué trata. Fue mi primera experiencia práctica con este tipo de sistemas y lo que me enganchó a la IA aplicada.
