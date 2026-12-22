// Editor de textos SOLO para desarrollo (`npm run dev`). No forma parte de la web publicada:
// la integración no hace nada en `astro build` y el guardado vive en el servidor de desarrollo.
// Recibe el texto antiguo y el nuevo, localiza el original en los archivos de contenido y lo sustituye.
import fs from "node:fs";
import path from "node:path";

const RUTA = "/__editor-textos";
const MAX_CUERPO = 1024 * 1024;

const normal = (t) => t.replace(/[\s\u00a0]+/g, " ").trim();
const minus1 = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const mayus1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ── Zonas editables de cada tipo de archivo: {ini, fin, tipo} ──
const esTexto = (s) => s.trim() && !/^(https?:|\/|\.|#)/.test(s) && !/^\d{4}-\d\d-\d\d$/.test(s) && !s.includes("@");

function zonasCadenas(src, desde, hasta, tipo) {
  const zonas = [];
  const re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"((?:[^"\\\n]|\\.)*)"/g;
  re.lastIndex = desde;
  for (let m; (m = re.exec(src)) && m.index < hasta; ) {
    if (m[1] === undefined || !esTexto(m[1])) continue;
    if (/(?:import|from)\s*\(?\s*$/.test(src.slice(Math.max(0, m.index - 12), m.index))) continue;
    zonas.push({ ini: m.index + 1, fin: m.index + 1 + m[1].length, tipo });
  }
  return zonas;
}

export function zonasDe(archivo, src) {
  if (archivo.endsWith(".ts")) return zonasCadenas(src, 0, src.length, "cadena");
  const cab = src.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  const finCab = cab ? cab[0].length : 0;
  if (archivo.endsWith(".md")) {
    const zonas = [];
    // Cabecera YAML: solo valores entre comillas; «tipo» y «visual» son listas cerradas
    let pos = 0;
    for (const linea of src.slice(0, finCab).split("\n")) {
      if (!/^(tipo|visual|repositorio|documento):/.test(linea)) {
        for (const m of linea.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
          if (esTexto(m[1])) zonas.push({ ini: pos + m.index + 1, fin: pos + m.index + 1 + m[1].length, tipo: "cadena" });
        }
      }
      pos += linea.length + 1;
    }
    zonas.push({ ini: finCab, fin: src.length, tipo: "markdown" });
    return zonas;
  }
  // .astro: cadenas del frontmatter, textos entre etiquetas, textos de la cabecera de página y cadenas de expresiones
  const zonas = finCab ? zonasCadenas(src, 0, finCab, "cadena") : [];
  const resto = src.slice(finCab).replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, (t) => " ".repeat(t.length));
  for (const m of resto.matchAll(/(?<=[>}])([^<>{}]+)(?=[<{])/g)) {
    if (m[1].trim()) zonas.push({ ini: finCab + m.index, fin: finCab + m.index + m[1].length, tipo: "html" });
  }
  for (const c of resto.matchAll(/<CabeceraPagina\b[^>]*>/g)) {
    for (const m of c[0].matchAll(/\b(?:titulo|texto)="([^"]*)"/g)) {
      const ini = finCab + c.index + m.index + m[0].indexOf('"') + 1;
      zonas.push({ ini, fin: ini + m[1].length, tipo: "atributo" });
    }
  }
  for (const m of resto.matchAll(/(?:\?|:|=>|\|\|)\s*"((?:[^"\\\n]|\\.)*)"/g)) {
    const ini = finCab + m.index + m[0].indexOf('"') + 1;
    if (esTexto(m[1])) zonas.push({ ini, fin: ini + m[1].length, tipo: "cadena" });
  }
  return zonas;
}

// Texto visible → expresión que lo encuentra en el código (espacios, comillas y puntos suspensivos tipográficos)
function patron(texto, tipo) {
  return [...normal(texto)].map((c) => {
    if (c === " ") return tipo === "html" ? "(?:\\s|&nbsp;)+" : "[\\s\\u00a0]+";
    if ("\"“”".includes(c)) return "(?:\\\\?\"|[“”]|&quot;)";
    if ("'‘’".includes(c)) return "['‘’]";
    if (c === "…") return "(?:…|\\.\\.\\.)";
    if (c === "–" || c === "—") return "(?:[–—]|-{2,3})";
    if (c === "&") return "(?:&amp;|&)";
    if (c === "\\") return "\\\\{1,2}";
    const e = c.replace(/[.*+?^${}()|[\]\/]/g, "\\$&");
    return tipo === "markdown" && /[*_[\]<>$`#]/.test(c) ? `\\\\?${e}` : e;
  }).join("");
}

function escapar(texto, tipo, inicioLinea) {
  if (tipo === "cadena") return JSON.stringify(texto).slice(1, -1);
  if (tipo === "atributo") return texto.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  if (tipo === "html") return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
  let t = texto.replace(/[\\*_[\]<>$`]/g, "\\$&");
  if (inicioLinea) t = t.replace(/^([#+-])/, "\\$1").replace(/^(\d+)([.)])(?=\s)/, "$1\\$2");
  return t;
}

const visible = (s, tipo) => normal(tipo === "cadena" ? s.replace(/\\(["\\])/g, "$1") : s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"'));

// fuentes: [{archivo, src}] por orden de preferencia. Devuelve {archivo, src} con el cambio aplicado o {error}.
export function aplicarCambio(fuentes, { antes, despues, cerca = [], orden: puesto, total }) {
  const viejo = normal(antes);
  // Se conservan los espacios duros entre cifra y unidad («120 €»); el resto son espacios normales
  const nuevo = normal(despues.replace(/(\d)\u00a0(?=[%€])/g, "$1\u0001")).replaceAll("\u0001", "\u00a0");
  if (!nuevo) return { error: "El texto no puede quedar vacío." };
  if (/^\d$/.test(viejo)) return { error: "Los números de los gráficos no se editan aquí." };
  // Textos que el código usa como clave (h.grupo === "Idiomas"): cambiarlos rompería la página
  const claves = new Set(fuentes.flatMap(({ src }) => [...src.matchAll(/[!=]==\s*"([^"\n]*)"/g)].map((m) => m[1])));
  for (const f of fuentes) f.zonas ??= zonasDe(f.archivo, f.src).filter((z) => z.tipo !== "cadena" || !claves.has(f.src.slice(z.ini, z.fin)));
  // Un texto compuesto solo se acepta si todas sus piezas son textos completos de los archivos
  const piezas = [...new Set(fuentes.flatMap((f) => f.piezas ??= f.zonas.filter((z) => z.tipo !== "markdown").map((z) => visible(f.src.slice(z.ini, z.fin), z.tipo)).filter((p) => /[\p{L}\p{N}]/u.test(p)).flatMap((p) => [p, minus1(p)])))].filter((p) => viejo.includes(p));
  const cubierto = (t) => { const q = t.replace(/^[^\p{L}\p{N}]+/u, ""); return !q || piezas.some((p) => { const i = t.indexOf(p); return i >= 0 && !/[\p{L}\p{N}]/u.test(t.slice(0, i)) && cubierto(t.slice(i + p.length)); }); };
  const niveles = [[], [], []]; // exacto · parte de un texto mayor · texto compuesto de varias piezas
  fuentes.forEach((f, orden) => {
    const { archivo, src } = f;
    for (const z of f.zonas) {
      const crudo = src.slice(z.ini, z.fin);
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${patron(viejo, z.tipo)}(?![\\p{L}\\p{N}])`, "gu");
      for (const m of crudo.matchAll(re)) {
        const exacto = z.tipo !== "markdown" && !crudo.slice(0, m.index).trim() && !crudo.slice(m.index + m[0].length).trim();
        if (!exacto && !/\p{L}/u.test(viejo)) continue; // un número suelto dentro de otra frase no es fiable
        const ini = z.ini + m.index;
        const inicioLinea = z.tipo === "markdown" && /(^|\n)\s*(?:(?:[-*+]|\d+\.|>|#+)\s+)?$/.test(src.slice(0, ini));
        niveles[exacto ? 0 : 1].push({ orden, ini, fin: ini + m[0].length, texto: escapar(nuevo, z.tipo, inicioLinea), largo: 0, plantilla: z.tipo === "html" || z.tipo === "atributo" });
      }
      if (z.tipo === "markdown") continue;
      const pieza = visible(crudo, z.tipo);
      for (const [p, vuelta] of [[pieza, (x) => x], [minus1(pieza), mayus1]]) {
        if (p.length < 2 || p === viejo) continue;
        for (let i = viejo.indexOf(p); i >= 0; i = viejo.indexOf(p, i + 1)) {
          const a = viejo.slice(0, i), b = viejo.slice(i + p.length);
          if (nuevo.length <= a.length + b.length || !nuevo.startsWith(a) || !nuevo.endsWith(b) || !cubierto(a) || !cubierto(b)) continue;
          const x = nuevo.slice(a.length, nuevo.length - b.length).trim();
          if (!x) continue;
          const sangria = crudo.length - crudo.trimStart().length, cola = crudo.length - crudo.trimEnd().length;
          niveles[2].push({ orden, ini: z.ini + sangria, fin: z.fin - cola, texto: escapar(vuelta(x), z.tipo), largo: p.length });
        }
        if (pieza === minus1(pieza)) break;
      }
    }
  });
  let cand = niveles.find((n) => n.length) ?? [];
  if (!cand.length) return { error: "Este texto se genera automáticamente o combina varios datos. Pídeme el cambio y lo hago yo." };
  const maximo = Math.max(...cand.map((c) => c.largo));
  cand = cand.filter((c) => c.largo === maximo);
  // Textos escritos en la propia plantilla: su orden en el archivo es el orden en la página
  const primero = cand.filter((c) => c.orden === cand[0].orden);
  if (cand.length > 1 && primero.every((c) => c.plantilla) && primero.length === total && primero[puesto]) cand = [primero[puesto]];
  if (cand.length > 1) {
    // Varias coincidencias: gana la que tiene más cerca los textos vecinos del recuadro
    const vecinos = cerca.map(normal).filter((t) => t.length > 1 && t !== viejo).slice(0, 12);
    for (const c of cand) {
      const src = fuentes[c.orden].src;
      c.dist = 0;
      for (const v of vecinos) {
        let d = 20000; // vecino que no está en este archivo
        for (const m of src.matchAll(new RegExp(patron(v, "cadena"), "gu"))) d = Math.min(d, m.index >= c.fin ? m.index - c.fin : Math.abs(c.ini - m.index - m[0].length));
        c.dist += d;
      }
    }
    cand.sort((a, b) => a.dist - b.dist || a.orden - b.orden);
    const mismos = cand.filter((c) => c.orden === cand[0].orden).sort((a, b) => a.ini - b.ini);
    // Empate: si en la página sale tantas veces como en el archivo, se usa el orden de aparición
    if (cand[0].dist === cand[1].dist && cand[0].orden === cand[1].orden && mismos.length === total && mismos[puesto]) cand = [mismos[puesto]];
    else if (cand[0].dist === cand[1].dist && cand[0].orden === cand[1].orden) return { error: "Este texto se repite en varios sitios y no sé cuál cambiar. Pídeme el cambio y lo hago yo." };
  }
  const c = cand[0], { archivo, src } = fuentes[c.orden];
  return { archivo, src: src.slice(0, c.ini) + c.texto + src.slice(c.fin) };
}

function listar(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? listar(p, ext) : e.name.endsWith(ext) && !e.name.startsWith("plantilla") ? [p] : [];
  });
}

function archivosDe(raiz, pagina) {
  const src = (...p) => path.join(raiz, "src", ...p);
  const partes = pagina.split("/").filter(Boolean);
  const md = [...listar(src("content"), ".md")];
  const orden = [];
  if (partes.length === 2) {
    orden.push(...md.filter((f) => path.basename(f, ".md") === partes[1]), src("pages", partes[0], "[id].astro"));
  } else {
    const base = partes[0] ?? "index";
    orden.push(src("pages", `${base}.astro`), src("pages", base, "index.astro"));
  }
  // Componentes que usa la página (y los que usan estos)
  const paginas = orden.filter((f) => f.endsWith(".astro") && fs.existsSync(f)), componentes = [];
  for (const f of paginas) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/from\s+"(\.[^"]+\.astro)"/g)) {
      const c = path.resolve(path.dirname(f), m[1]);
      if (c.startsWith(src("components")) && !paginas.includes(c)) { paginas.push(c); componentes.push(c); }
    }
  }
  orden.push(src("data", "perfil.ts"), ...(paginas.some((f) => /getCollection/.test(fs.readFileSync(f, "utf8"))) ? md : []), ...componentes);
  return [...new Set(orden)].filter((f) => fs.existsSync(f));
}

export default function editorTextos() {
  return {
    name: "editor-textos",
    hooks: {
      "astro:config:setup": ({ command, injectScript, updateConfig, config }) => {
        if (command !== "dev") return;
        const raiz = decodeURIComponent(config.root.pathname).replace(/^\/([A-Za-z]:)/, "$1");
        const historial = [], copiados = new Set();
        const copias = path.join(raiz, "node_modules", ".cache", "editor-textos", new Date().toISOString().replace(/[:.]/g, "-"));
        injectScript("page", 'import "/scripts/editor-textos/cliente.js";');
        updateConfig({ vite: { plugins: [{ name: "editor-textos", configureServer(server) {
          server.middlewares.use(RUTA, async (req, res) => {
            const responder = (estado, datos) => { res.statusCode = estado; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(datos)); };
            // Solo desde la propia página abierta en este ordenador
            const host = req.headers.host ?? "";
            if (req.method !== "POST" || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) || req.headers.origin !== `http://${host}` || !/^application\/json\b/.test(req.headers["content-type"] ?? "")) return responder(403, { error: "No permitido." });
            try {
              const trozos = []; let total = 0;
              for await (const t of req) { total += t.length; if (total > MAX_CUERPO) return responder(413, { error: "Texto demasiado largo." }); trozos.push(t); }
              const d = JSON.parse(Buffer.concat(trozos).toString("utf8"));
              // Cada pestaña deshace solo sus propios cambios
              const cliente = String(d.cliente ?? "");
              if (d.accion === "deshacer") {
                const pos = historial.findLastIndex((h) => h.cliente === cliente), u = historial[pos];
                if (!u) return responder(409, { error: "No hay cambios que deshacer." });
                if (fs.readFileSync(u.archivo, "utf8") !== u.despues) return responder(409, { error: "El archivo ha cambiado después; no lo deshago para no perder nada." });
                fs.writeFileSync(u.archivo, u.antes); historial.splice(pos, 1);
                return responder(200, { ok: true });
              }
              const leer = () => archivosDe(raiz, String(d.pagina)).map((archivo) => ({ archivo, src: fs.readFileSync(archivo, "utf8") }));
              // Qué textos de la página se pueden guardar: solo esos se ofrecen para editar
              if (d.accion === "comprobar") {
                const fuentes = leer();
                return responder(200, { editables: d.textos.slice(0, 600).map((t) => !aplicarCambio(fuentes, { ...t, despues: `${t.antes.trim()} x` }).error) });
              }
              if (typeof d.antes !== "string" || typeof d.despues !== "string" || typeof d.pagina !== "string" || !d.antes.trim()) return responder(400, { error: "Petición incompleta." });
              const fuentes = leer();
              const r = aplicarCambio(fuentes, { antes: d.antes, despues: d.despues, cerca: Array.isArray(d.cerca) ? d.cerca.filter((t) => typeof t === "string") : [], orden: d.orden, total: d.total });
              if (r.error) return responder(422, { error: r.error });
              const antes = fuentes.find((f) => f.archivo === r.archivo).src;
              if (!copiados.has(r.archivo)) { fs.mkdirSync(copias, { recursive: true }); fs.writeFileSync(path.join(copias, path.basename(r.archivo)), antes); copiados.add(r.archivo); }
              fs.writeFileSync(r.archivo, r.src);
              historial.push({ cliente, archivo: r.archivo, antes, despues: r.src });
              responder(200, { ok: true, archivo: path.relative(raiz, r.archivo).replace(/\\/g, "/") });
            } catch { responder(500, { error: "No se pudo guardar el cambio." }); }
          });
        } }] } });
      },
    },
  };
}
