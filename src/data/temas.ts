import type { CollectionEntry } from "astro:content";

// Temas (tarjetas) de la página Proyectos, en el orden en que se muestran. Los que no tienen proyectos publicados no aparecen.
// Dentro de cada uno van del más reciente al más antiguo; con `enOrden`, al revés (primero el TFG y luego su continuación).
// Para añadir uno, basta con sumarlo aquí y usar su nombre en el campo `tema` del proyecto.
export const temas = [
  { nombre: "TFG", slug: "tfg", texto: "Mi Trabajo de Fin de Grado y su continuación.", enOrden: true },
  { nombre: "Optimización", slug: "optimizacion", texto: "Decidir el mejor reparto cuando hay límites.", enOrden: false },
  { nombre: "Inteligencia Artificial", slug: "inteligencia-artificial", texto: "Automatizar tareas con IA generativa.", enOrden: false },
  { nombre: "Machine Learning", slug: "machine-learning", texto: "Modelos que aprenden a clasificar con datos.", enOrden: false },
] as const;

export const nombresTemas = temas.map((t) => t.nombre);

// `proyectos` debe venir de `publicados()` (del más reciente al más antiguo)
export const carpetas = (proyectos: CollectionEntry<"proyectos">[]) =>
  temas
    .map((t) => {
      const suyos = proyectos.filter((p) => p.data.tema === t.nombre);
      return { ...t, href: `/portfolio/temas/${t.slug}`, proyectos: t.enOrden ? suyos.reverse() : suyos };
    })
    .filter((c) => c.proyectos.length > 0);
