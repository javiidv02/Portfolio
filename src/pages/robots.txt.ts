import type { APIRoute } from "astro";

// robots.txt generado en la build con el dominio configurado en astro.config.mjs
export const GET: APIRoute = ({ site }) => {
  const sitio = (site?.toString() || "https://mi-portfolio-neon-chi.vercel.app").replace(/\/$/, "");
  const cuerpo = ["User-agent: *", "Allow: /", "", `Sitemap: ${sitio}/sitemap.xml`, ""].join("\n");
  return new Response(cuerpo, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
