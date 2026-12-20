import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

export default defineConfig({
  site: "https://mi-portfolio-neon-chi.vercel.app",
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
