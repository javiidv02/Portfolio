import test from "node:test";
import assert from "node:assert/strict";
import { aplicarCambio } from "../scripts/editor-textos/servidor.mjs";

const datos = { archivo: "perfil.ts", src: `import x from "Uno";
const emisor = "Meta";
// "Comentario"
export const e = [
  { puesto: "Analista", empresa: "Uni", fechas: "Expedida en 2024" },
  { puesto: "Analista", empresa: "GreenE", idioma: "Español (nativo)" },
];
export const rol = "Analista de medición";` };
const md = { archivo: "a.md", src: `---\ntitulo: "Hola"\ntipo: "TFG"\n---\n\nUn texto con **negrita** y\notra línea… fin.\n` };
const astro = { archivo: "p.astro", src: `---\nconst a = 1;\n---\n<CabeceraPagina titulo="Perfil" texto="Mi texto." />\n<p class="Hola">{rol} en t2ó</p><h2>Título</h2>` };
const cambia = (f, antes, despues, cerca) => aplicarCambio([f], { antes, despues, cerca });

test("sustituye un texto exacto y escapa las comillas", () => {
  assert.match(cambia(datos, "GreenE", 'Green "E" \\').src, /empresa: "Green \\"E\\" \\\\"/);
});
test("con textos repetidos elige el que está junto a sus vecinos", () => {
  const r = cambia(datos, "Analista", "Técnico", ["GreenE"]).src;
  assert.match(r, /"Analista", empresa: "Uni"/); assert.match(r, /"Técnico", empresa: "GreenE"/);
});
test("sin vecinos que lo aclaren no cambia nada", () => assert.ok(cambia(datos, "Analista", "Técnico").error));
test("cambia una parte de un texto mayor", () => assert.match(cambia(datos, "nativo", "materno").src, /Español \(materno\)/));
test("cambia una pieza de un texto compuesto y recupera la mayúscula", () => {
  assert.match(cambia(datos, "Meta, expedida en 2024", "Meta, expedida en 2025").src, /"Expedida en 2025"/);
  assert.match(aplicarCambio([astro, datos], { antes: "Analista de medición en t2ó", despues: "Analista de datos en t2ó" }).src, /rol = "Analista de datos"/);
  assert.match(aplicarCambio([astro, datos], { antes: "Analista de medición en t2ó", despues: "Analista de medición en Madrid" }).src, /\{rol\} en Madrid</);
});
test("Markdown: salto de línea, puntos suspensivos y caracteres especiales", () => {
  assert.match(cambia(md, " y otra línea… fin.", "y *esto* cuesta 5$").src, /\*\*negrita\*\* y \\\*esto\\\* cuesta 5\\\$/);
});
test("Astro: cabecera y texto entre etiquetas, sin inyectar código", () => {
  assert.match(cambia(astro, "Mi texto.", 'Un "a"').src, /texto="Un &quot;a&quot;"/);
  assert.match(cambia(astro, "Título", "<b>{x}</b>").src, /<h2>&lt;b&gt;&#123;x&#125;&lt;\/b&gt;<\/h2>/);
});
test("no toca comentarios, imports, tipos ni clases, ni admite textos vacíos", () => {
  for (const [f, t] of [[datos, "Comentario"], [datos, "Uno"], [md, "TFG"], [astro, "Hola"]]) assert.ok(cambia(f, t, "Otro").error, t);
  assert.ok(cambia(datos, "GreenE", "  ").error);
});
test("no toca textos usados como clave ni piezas sueltas de otra frase", () => {
  const clave = { archivo: "b.astro", src: `---\nconst x = g.find((h) => h.grupo === "Idiomas");\n---\n<h2>proyecto</h2>` };
  assert.ok(cambia(clave, "Idiomas", "Lenguas").error);
  assert.ok(cambia(clave, "Ver proyecto", "Ver trabajo").error);
});
test("dos textos iguales de la plantilla se distinguen por su orden", () => {
  const f = { archivo: "c.astro", src: "<a>Igual</a><h2>Igual</h2>" };
  assert.equal(aplicarCambio([f], { antes: "Igual", despues: "Otro", orden: 1, total: 2 }).src, "<a>Igual</a><h2>Otro</h2>");
});
