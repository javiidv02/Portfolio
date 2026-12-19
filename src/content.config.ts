import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Cada proyecto es un archivo .md dentro de src/content/proyectos/
const proyectos = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/proyectos" }),
  schema: z.object({
    titulo: z.string(),
    resumen: z.string(), // una o dos frases para la lista
    fecha: z.coerce.date(),
    etiquetas: z.array(z.string()).default([]),
    repositorio: z.string().url().optional(), // enlace a GitHub con el detalle técnico
    documento: z.string().url().optional(), // enlace a la memoria o publicación (PDF, repositorio institucional...)
    documentoTexto: z.string().default("Leer el documento completo"),
    ficha: z.array(z.object({ k: z.string(), v: z.string() })).default([]), // ficha técnica (Datos, Método, Validación...)
    visual: z.enum(["tfg", "cancer", "rag"]).optional(), // gráfico del proyecto (src/components/visuales)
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
