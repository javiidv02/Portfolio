import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { nombresTemas } from "./data/temas";

// Cada proyecto es un archivo .md dentro de src/content/proyectos/
const proyectos = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/proyectos" }),
  schema: z.object({
    titulo: z.string(),
    resumen: z.string(), // una o dos frases para la lista
    fecha: z.coerce.date(),
    etiquetas: z.array(z.string()).default([]),
    tema: z.enum(nombresTemas), // grupo en la página Proyectos (src/data/temas.ts)
    tipo: z.enum(["TFG", "Académico", "Personal"]).default("Académico"), // origen del proyecto (nunca se presenta como encargo de cliente)
    contexto: z.string().default(""), // una línea con el contexto real: título, institución, curso, equipo…
    repositorio: z.string().url().optional(), // enlace a GitHub con el detalle técnico
    documento: z.string().url().optional(), // enlace a la memoria o publicación (PDF, repositorio institucional...)
    documentoTexto: z.string().default("Leer el documento completo"),
    ficha: z.array(z.object({ k: z.string(), v: z.string() })).default([]), // ficha técnica (Datos, Método, Validación...)
    visual: z.enum(["tfg", "cancer", "rag", "presupuesto", "optimo", "demanda"]).optional(), // gráfico del proyecto (src/components/visuales)
    borrador: z.boolean().default(false), // true = no se publica
  }),
});

// Cada post es un archivo .md dentro de src/content/posts/
const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    titulo: z.string(),
    resumen: z.string(),
    fecha: z.coerce.date(),
    etiquetas: z.array(z.string()).default([]),
    borrador: z.boolean().default(false),
  }),
});

export const collections = { proyectos, posts };
