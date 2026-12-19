import { defineConfig } from "astro/config";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

export default defineConfig({
  site: "https://mi-portfolio-neon-chi.vercel.app",
  // Fórmulas en LaTeX dentro de los .md: $...$ en línea y $$...$$ en bloque (se renderizan con KaTeX al compilar)
  markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] },
});
