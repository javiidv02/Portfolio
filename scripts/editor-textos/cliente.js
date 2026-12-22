// Editor de textos en la propia página. Solo se carga con `npm run dev` (ver servidor.mjs).
const CLAVE = "editor-textos";
const FUERA = "svg, .katex, button, script, style, time, dialog, .tarjeta-visual, .tarjeta-tipo, .portada h1";
let activo = sessionStorage.getItem(CLAVE) === "1";
let cola = Promise.resolve();
const pendientes = new Set(); // recuadros con texto escrito que no se ha podido guardar
const guardados = new Set(); // textos nuevos que deben verse antes de recargar
const cliente = (sessionStorage[`${CLAVE}-id`] ??= crypto.randomUUID());
let panel, estado;

// Al guardar cambian los archivos: se aplaza la recarga automática para no cortar lo que se está escribiendo
if (import.meta.hot) import.meta.hot.on("vite:beforeFullReload", () => (activo ? new Promise(() => {}) : undefined));

const nodos = (el) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() && !n.parentElement.closest(FUERA) ? 1 : 2) });
  const r = []; while (w.nextNode()) r.push(w.currentNode); return r;
};
const textos = (el) => nodos(el).map((n) => n.data);
const avisar = (t, error) => { estado.textContent = t; estado.classList.toggle("ed-error", !!error); };
const enviar = async (datos) => {
  const r = await fetch("/__editor-textos", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: datos.accion !== "comprobar", body: JSON.stringify({ cliente, ...datos }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "No se pudo guardar.");
  return j;
};

function unidades() {
  const con = new Set();
  for (const n of nodos(document.querySelector("main") ?? document.body)) con.add(n.parentElement);
  return [...con].filter((e) => { for (let p = e.parentElement; p; p = p.parentElement) if (con.has(p)) return false; return true; });
}

const limpio = (t) => t.replace(/\s+/g, " ").trim();
// Datos que permiten al servidor saber cuál de los textos iguales es este
function contexto(el, texto, propios) {
  const caja = el.closest("li, article, section, header") ?? el.parentElement;
  const cerca = [...new Set([...textos(caja), ...textos(caja.parentElement ?? caja)])].filter((t) => !textos(el).includes(t));
  const iguales = unidades().filter((u) => (u === el ? propios : textos(u)).some((t) => limpio(t) === limpio(texto)));
  return { pagina: location.pathname, antes: texto, cerca: [...propios.filter((t) => t !== texto), ...cerca].slice(0, 12), orden: iguales.indexOf(el), total: iguales.length };
}

function fallo(el, mensaje) { pendientes.add(el); el.classList.add("ed-fallo"); avisar(mensaje, true); }

// Un mismo texto del archivo puede salir en varios recuadros («Verificar credencial»): se actualizan todos
async function igualar(el, viejo, nuevo) {
  const otros = [...document.querySelectorAll("[data-ed]")].filter((o) => o !== el && o._guardado.some((t) => limpio(t) === limpio(viejo)));
  if (!otros.length) return;
  const { editables } = await enviar({ accion: "comprobar", pagina: location.pathname, textos: otros.map((o) => contexto(o, o._guardado.find((t) => limpio(t) === limpio(viejo)), o._guardado)) });
  otros.forEach((o, i) => {
    if (editables[i]) return;
    for (const n of nodos(o)) if (limpio(n.data) === limpio(viejo)) n.data = nuevo;
    o._guardado = o._guardado.map((t) => (limpio(t) === limpio(viejo) ? nuevo : t)); o._html = o.innerHTML;
  });
}

function guardar(el) {
  cola = cola.then(async () => {
    el.normalize(); // al escribir junto a un enlace, el navegador parte el texto en dos
    const ahora = textos(el), previo = el._guardado;
    if (ahora.join("\u0000") === previo.join("\u0000")) { pendientes.delete(el); el.classList.remove("ed-fallo"); return; }
    if (ahora.length !== previo.length) return fallo(el, "Sin guardar: has borrado entera (o añadido) una parte junto a un enlace o negrita, o el texto completo. Pulsa Esc dentro del recuadro para recuperarla.");
    avisar("Guardando…");
    try {
      for (let i = 0; i < previo.length; i++) {
        if (limpio(ahora[i]) === limpio(previo[i])) continue;
        await enviar({ ...contexto(el, previo[i], [...previo]), despues: ahora[i] });
        guardados.delete(limpio(previo[i])); guardados.add(limpio(ahora[i]));
        const viejo = previo[i];
        previo[i] = ahora[i];
        await igualar(el, viejo, ahora[i]);
      }
      el._html = el.innerHTML; pendientes.delete(el); el.classList.remove("ed-fallo"); avisar("Guardado");
    } catch (e) { fallo(el, `Sin guardar: ${e.message}`); }
  });
}

function preparar(el) {
  if (el.dataset.ed) return;
  el.dataset.ed = "1";
  el._guardado = textos(el); el._html = el.innerHTML; // última versión guardada en el archivo
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); el.blur(); }
    if (e.key === "Escape") { el.innerHTML = el._html; el.blur(); }
  });
  el.addEventListener("blur", () => guardar(el));
}

// Espera a que el servidor ya sirva los textos nuevos: si se recarga antes, se vería el original
async function esperarCambios() {
  avisar("Actualizando la página…");
  for (let i = 0; i < 60; i++) {
    const d = new DOMParser().parseFromString(await (await fetch(location.href, { cache: "no-store" })).text(), "text/html");
    const t = limpio(d.body.textContent);
    if ([...guardados].every((g) => t.includes(g))) return;
    await new Promise((r) => setTimeout(r, 250));
  }
}

async function pintar() {
  document.documentElement.classList.toggle("ed-activo", activo);
  panel.querySelector("[data-ed-alternar]").textContent = activo ? "Terminar" : "Editar textos";
  panel.querySelector("[data-ed-deshacer]").hidden = !activo;
  if (!activo) { avisar(""); for (const el of document.querySelectorAll("[data-ed]")) el.removeAttribute("contenteditable"); return; }
  avisar("Preparando los textos…");
  const lista = unidades(), partes = lista.map((el) => textos(el));
  try {
    const { editables } = await enviar({ accion: "comprobar", pagina: location.pathname, textos: lista.flatMap((el, i) => partes[i].map((t) => contexto(el, t, partes[i]))) });
    let k = 0;
    lista.forEach((el, i) => {
      const vale = partes[i].map(() => editables[k++]).every(Boolean);
      if (!vale || !activo || !el.isConnected) return;
      preparar(el); el.setAttribute("contenteditable", "plaintext-only"); el.spellcheck = true;
    });
    if (activo) avisar("Pulsa un texto con borde y escribe. Intro guarda, Esc cancela.");
  } catch (e) { avisar(e.message, true); }
}

function montar() {
  if (!document.getElementById("ed-estilo")) {
    const s = document.createElement("style"); s.id = "ed-estilo";
    s.textContent = `
      #ed-panel { position: fixed; right: 1rem; bottom: 1rem; z-index: 9999; display: flex; align-items: center; gap: .5rem; padding: .5rem; max-width: calc(100vw - 2rem); background: #fff; border: 1px solid #C9D3E1; box-shadow: 0 8px 24px -12px rgba(21,32,51,.4); font: 500 14px/1.4 var(--sans); color: #152033; }
      #ed-panel button { min-height: 36px; padding: .35rem .8rem; border: 1px solid var(--acento); background: #fff; color: var(--acento); font: inherit; cursor: pointer; white-space: nowrap; }
      #ed-panel [data-ed-alternar] { background: var(--acento); color: #fff; }
      #ed-panel span:empty { display: none; } #ed-panel .ed-error { color: #B42318; }
      .ed-activo [contenteditable] { outline: 1px dashed #9DB2CC; outline-offset: 3px; cursor: text; }
      .ed-activo [contenteditable]:hover { background: rgba(53,105,159,.08); }
      .ed-activo [contenteditable].ed-fallo { outline: 2px solid #B42318; }
      .ed-activo main a::before, .ed-activo main a::after { pointer-events: none; }
      .ed-activo [contenteditable]:focus { outline: 2px solid var(--acento-2); background: #fff; color: #152033; }
      @media (max-width: 760px) { #ed-panel { bottom: 5.5rem; } }
      @media print { #ed-panel { display: none; } }`;
    document.head.append(s);
  }
  panel = document.getElementById("ed-panel");
  if (!panel) {
    panel = document.createElement("div"); panel.id = "ed-panel";
    panel.innerHTML = '<span role="status"></span><button type="button" data-ed-deshacer>Deshacer</button><button type="button" data-ed-alternar></button>';
    document.body.append(panel);
    panel.querySelector("[data-ed-alternar]").addEventListener("click", async () => {
      if (activo) {
        await cola;
        for (const el of pendientes) if (!el.isConnected) pendientes.delete(el);
        if (pendientes.size) { const [el] = pendientes; el.scrollIntoView({ block: "center" }); el.focus(); return avisar("Hay un texto sin guardar, marcado en rojo. Corrígelo o pulsa Esc para dejarlo como estaba.", true); }
        if (guardados.size) await esperarCambios();
      }
      activo = !activo; sessionStorage.setItem(CLAVE, activo ? "1" : "0");
      if (!activo && guardados.size) return location.reload();
      pintar();
    });
    panel.querySelector("[data-ed-deshacer]").addEventListener("click", async () => {
      await cola;
      try { await enviar({ accion: "deshacer" }); guardados.clear(); await new Promise((r) => setTimeout(r, 1200)); location.reload(); } catch (e) { avisar(e.message, true); }
    });
  }
  estado = panel.querySelector("span");
  pintar();
}

// En modo edición, pulsar un enlace o botón del contenido coloca el cursor en vez de abrirlo
document.addEventListener("click", (e) => { if (activo && e.target.closest?.("[contenteditable]")) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener("astro:page-load", () => { guardados.clear(); pendientes.clear(); montar(); });
if (document.readyState !== "loading") montar(); else document.addEventListener("DOMContentLoaded", montar);
