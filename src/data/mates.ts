// Texto con fórmulas LaTeX en línea ($...$) renderizadas con KaTeX al compilar.
import katex from "katex";

const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const tex = (formula: string, bloque = false) =>
  katex.renderToString(formula, { displayMode: bloque, throwOnError: true, strict: false, output: "htmlAndMathml" });

export const conMates = (texto: string) =>
  texto
    .split(/(\$[^$]+\$)/g)
    .map((p) => (p.length > 2 && p.startsWith("$") && p.endsWith("$") ? tex(p.slice(1, -1)) : escapar(p)))
    .join("");
