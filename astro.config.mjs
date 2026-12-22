import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import contactoHandler from "./api/contacto.js";
import editorTextos from "./scripts/editor-textos/servidor.mjs";

// En `astro dev`, /api/contacto usa la misma función serverless que se despliega en Vercel.
const contactoApiEnDev = {
  name: "contacto-api-dev",
  configureServer(server) {
    server.middlewares.use("/api/contacto", async (req, res) => {
      try {
        await contactoHandler(req, res);
      } catch {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ ok: false, error: "No se pudo procesar la solicitud." }));
      }
    });
  },
};

export default defineConfig({
  site: "https://mi-portfolio-neon-chi.vercel.app",
  // Editor de textos en la página: solo existe en `astro dev`, nunca en la web publicada
  integrations: [editorTextos()],
  vite: {
    plugins: [contactoApiEnDev],
  },
  // Sin barra de herramientas de desarrollo: no debe tapar la navegación móvil ni el contenido
  devToolbar: { enabled: false },
  // Fórmulas en LaTeX dentro de los .md: $...$ en línea y $$...$$ en bloque (se renderizan con KaTeX al compilar)
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
