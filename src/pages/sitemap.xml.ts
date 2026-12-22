import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { publicados } from "../data/util";
import { carpetas } from "../data/temas";

// Sitemap estático generado en la build (sin dependencias externas):
// incluye las páginas fijas y cada proyecto o artículo publicado.
export const GET: APIRoute = async ({ site }) => {
  const base = (site?.toString() || "https://mi-portfolio-neon-chi.vercel.app").replace(/\/$/, "");
  const proyectos = publicados(await getCollection("proyectos"));
  const posts = publicados(await getCollection("posts"));
  const rutas = [
    "/",
    "/sobre-mi/",
    "/portfolio/",
    "/privacidad/",
    ...carpetas(proyectos).map((c) => `${c.href}/`),
    ...proyectos.map((p) => `/portfolio/${p.id}/`),
    ...(posts.length ? ["/posts/", ...posts.map((p) => `/posts/${p.id}/`)] : []),
  ];
  const cuerpo =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    rutas.map((r) => `  <url><loc>${base}${r}</loc></url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(cuerpo, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
