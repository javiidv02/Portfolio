// Función serverless de Vercel (Node): recibe el formulario de contacto, filtra
// spam, publicidad, mensajes inapropiados y mensajes sin sentido con un modelo
// multiclase local + heurísticas, aplica límites de envío y manda el correo con
// Resend. No almacena los mensajes ni registra datos personales en los logs.
//
// Variables de entorno (configurar en Vercel, nunca en el repositorio):
//   RESEND_API_KEY      obligatoria · clave de API de Resend
//   CONTACTO_PARA       obligatoria · dirección que recibe los mensajes
//   CONTACTO_REMITENTE  opcional    · remitente verificado ("Nombre <correo>");
//                                     por defecto: "Portfolio <onboarding@resend.dev>"

import { MODELO } from "./contacto-modelo.js";

const RESEND_URL = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = 8000;
const MAX_CUERPO = 16000;
const ESPERA_MINIMA_MS = 1200;

// Límite por persona = por correo electrónico que escribe en el formulario:
// 3 mensajes por dirección y día. La IP solo actúa como red de seguridad.
const LIMITE_POR_CORREO = 3;
const VENTANA_CORREO_MS = 24 * 60 * 60 * 1000;
const LIMITE_POR_IP = 10;
const VENTANA_IP_MS = 10 * 60 * 1000;

// Clasificador multiclase (TF-IDF + regresión logística, scripts/entrenar-modelo.py).
// `probabilidad` es la probabilidad de que el mensaje NO sea legítimo.
const UMBRAL_SPAM = 0.9; // a partir de aquí se rechaza el mensaje
const UMBRAL_AVISO = 0.6; // entre ambos umbrales se envía marcado como posible spam
const UMBRAL_SIN_SENTIDO = 0.6; // probabilidad de la clase sin_sentido para rechazar

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN = { nombre: 2, mensaje: 10 };
const MAX = { nombre: 80, correo: 254, asunto: 120, mensaje: 3000 };

// Límites básicos en memoria por instancia (no son contadores globales distribuidos).
const envios = new Map();

function responder(res, estado, cuerpo, cabeceras = {}) {
  res.statusCode = estado;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  for (const [clave, valor] of Object.entries(cabeceras)) res.setHeader(clave, valor);
  res.end(JSON.stringify(cuerpo));
}

function esMismoOrigen(req) {
  const sitio = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (sitio && sitio !== "same-origin" && sitio !== "none") return false;
  const origen = req.headers.origin;
  if (!origen) return true;
  try {
    const hostOrigen = new URL(String(origen)).host.toLowerCase();
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    return Boolean(host) && hostOrigen === host;
  } catch {
    return false;
  }
}

function parsearJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

async function leerCuerpo(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") return { json: parsearJson(req.body) };
    if (Buffer.isBuffer(req.body)) return { json: parsearJson(req.body.toString("utf8")) };
    if (typeof req.body === "object") return { json: req.body };
  }
  const trozos = [];
  let total = 0;
  for await (const trozo of req) {
    const buffer = Buffer.isBuffer(trozo) ? trozo : Buffer.from(trozo);
    total += buffer.length;
    if (total > MAX_CUERPO) return { grande: true };
    trozos.push(buffer);
  }
  return { json: parsearJson(Buffer.concat(trozos).toString("utf8")) };
}

function limpiarLinea(valor) {
  if (typeof valor !== "string") return "";
  return valor
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function limpiarMensaje(valor) {
  if (typeof valor !== "string") return "";
  return valor
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function validar(cuerpo) {
  const datos = {
    nombre: limpiarLinea(cuerpo.nombre),
    correo: limpiarLinea(cuerpo.correo),
    asunto: limpiarLinea(cuerpo.asunto),
    mensaje: limpiarMensaje(cuerpo.mensaje),
  };
  const errores = {};

  if (datos.nombre.length === 0) errores.nombre = "Escribe tu nombre.";
  else if (datos.nombre.length < MIN.nombre) errores.nombre = "El nombre debe tener al menos 2 caracteres.";
  else if (datos.nombre.length > MAX.nombre) errores.nombre = "El nombre no puede superar los 80 caracteres.";

  if (datos.correo.length === 0) errores.correo = "Escribe tu correo electrónico.";
  else if (datos.correo.length > MAX.correo || !RE_CORREO.test(datos.correo)) {
    errores.correo = "Escribe un correo electrónico válido.";
  }

  if (datos.asunto.length === 0) errores.asunto = "Escribe un asunto.";
  else if (datos.asunto.length > MAX.asunto) errores.asunto = "El asunto no puede superar los 120 caracteres.";

  if (datos.mensaje.length === 0) errores.mensaje = "Escribe un mensaje.";
  else if (datos.mensaje.length < MIN.mensaje) errores.mensaje = "El mensaje debe tener al menos 10 caracteres.";
  else if (datos.mensaje.length > MAX.mensaje) errores.mensaje = "El mensaje no puede superar los 3000 caracteres.";

  return Object.keys(errores).length > 0 ? { errores } : { datos };
}

// ── Filtro de spam / sinsentido (100 % local, sin servicios externos) ────────

function palabrasDe(texto) {
  const normalizado = String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return normalizado.match(/[a-z0-9]{2,}/g) || [];
}

const RISA = /^(ja|je|ji|jo|ju|jaja|jeje|jiji|jajaja+|jejeje+|jj|kk|ok|okay|si|no)$/;

function esPalabraRara(palabra) {
  if (RISA.test(palabra)) return false;
  if (!/[aeiou]/.test(palabra)) return true;
  if (/(.)\1{5,}/.test(palabra)) return true;
  const distintos = new Set(palabra).size;
  return palabra.length >= 5 && distintos / palabra.length < 0.4;
}

function esSinSentido(texto) {
  const palabras = palabrasDe(texto);
  if (palabras.length === 0) return true;
  const conVocal = palabras.filter((p) => /[aeiou]/.test(p)).length;
  if (conVocal < 2) return true;
  const raras = palabras.filter(esPalabraRara).length;
  if (raras / palabras.length >= 0.5) return true;
  const unicas = new Set(palabras).size;
  if (palabras.length >= 6 && unicas / palabras.length <= 0.35) return true;
  const letras = String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
  if (letras.length >= 15) {
    const vocales = (letras.match(/[aeiou]/g) || []).length;
    if (vocales / letras.length < 0.2) return true;
  }
  return false;
}

const CLASES_MODELO = MODELO.clases;
const N_CLASES = CLASES_MODELO.length;
const INDICE_TERMINOS = new Map(MODELO.terminos.split(" ").map((termino, indice) => [termino, indice]));
const RE_URL = /https?:\/\/\S+|www\.\S+/g;
const RE_TOKEN = /[a-z0-9]{2,}/g;

function normalizarParaModelo(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(RE_URL, " url ");
}

function caracteristicasDe(texto) {
  const tokens = normalizarParaModelo(texto).match(RE_TOKEN) || [];
  const salida = [];
  for (const token of tokens) salida.push(`w:${token}`);
  for (let i = 0; i + 1 < tokens.length; i++) salida.push(`b:${tokens[i]}_${tokens[i + 1]}`);
  if (MODELO.caracteres) {
    for (const token of tokens) {
      const relleno = `<${token}>`;
      for (let n = 3; n <= 5; n++) {
        for (let i = 0; i + n <= relleno.length; i++) salida.push(`c:${relleno.slice(i, i + n)}`);
      }
    }
  }
  return salida;
}

function probabilidadesModelo(texto) {
  const cuentas = new Map();
  for (const caracteristica of caracteristicasDe(texto)) {
    const indice = INDICE_TERMINOS.get(caracteristica);
    if (indice !== undefined) cuentas.set(indice, (cuentas.get(indice) || 0) + 1);
  }
  let norma = 0;
  const activos = [];
  for (const [indice, cuenta] of cuentas) {
    const valor = cuenta * MODELO.idf[indice];
    activos.push([indice, valor]);
    norma += valor * valor;
  }
  norma = Math.sqrt(norma) || 1;
  const z = new Array(N_CLASES).fill(0);
  for (const [indice, valor] of activos) {
    const v = valor / norma;
    for (let c = 0; c < N_CLASES; c++) z[c] += v * MODELO.pesos[c][indice];
  }
  let maximo = -Infinity;
  for (let c = 0; c < N_CLASES; c++) {
    z[c] = z[c] / MODELO.escala + MODELO.sesgos[c];
    if (z[c] > maximo) maximo = z[c];
  }
  let suma = 0;
  const exponenciales = z.map((valor) => {
    const e = Math.exp(valor - maximo);
    suma += e;
    return e;
  });
  const probabilidades = {};
  for (let c = 0; c < N_CLASES; c++) probabilidades[CLASES_MODELO[c]] = exponenciales[c] / suma;
  return probabilidades;
}

/**
 * Analiza un mensaje antes de enviarlo.
 * @returns {{ clase: string, probabilidad: number, probabilidades: Record<string, number>, sinSentido: boolean, rechazar: boolean, avisar: boolean }}
 */
export function analizarMensaje(datos) {
  const mensaje = typeof datos?.mensaje === "string" ? datos.mensaje : "";
  const asunto = typeof datos?.asunto === "string" ? datos.asunto : "";
  const heuristicoSinSentido = esSinSentido(mensaje);
  const probs = probabilidadesModelo(`${asunto} ${mensaje}`);
  let claseModelo = CLASES_MODELO[0];
  let mejor = -Infinity;
  for (const clase of CLASES_MODELO) {
    if (probs[clase] > mejor) {
      mejor = probs[clase];
      claseModelo = clase;
    }
  }
  const sinSentido = heuristicoSinSentido || (probs.sin_sentido ?? 0) >= UMBRAL_SIN_SENTIDO;
  const probabilidad = 1 - (probs.legit ?? 0);
  const rechazar = sinSentido || probabilidad >= UMBRAL_SPAM;
  const avisar = !rechazar && probabilidad >= UMBRAL_AVISO;
  const redondear = (valor) => Math.round(valor * 1000) / 1000;
  const probabilidades = {};
  for (const clase of CLASES_MODELO) probabilidades[clase] = redondear(probs[clase]);
  return {
    clase: sinSentido ? "sin_sentido" : claseModelo,
    probabilidad: redondear(probabilidad),
    probabilidades,
    sinSentido,
    rechazar,
    avisar,
  };
}

// ── Límite de envíos ─────────────────────────────────────────────────────────

function ipDe(req) {
  const reenviada = req.headers["x-forwarded-for"];
  const primera = Array.isArray(reenviada) ? reenviada[0] : String(reenviada || "").split(",")[0];
  return primera.trim() || req.socket?.remoteAddress || "desconocida";
}

function marcasRecientes(clave, ventana, ahora) {
  const marcas = envios.get(clave);
  if (!marcas) return [];
  const vigentes = marcas.filter((marca) => ahora - marca < ventana);
  if (vigentes.length > 0) envios.set(clave, vigentes);
  else envios.delete(clave);
  return vigentes;
}

function registrarEnvio(clave, ahora) {
  const marcas = envios.get(clave);
  if (marcas) marcas.push(ahora);
  else envios.set(clave, [ahora]);
  if (envios.size > 1000) {
    for (const [k, ms] of envios) {
      if (!ms.some((marca) => ahora - marca < VENTANA_CORREO_MS)) envios.delete(k);
    }
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return responder(res, 405, { ok: false, error: "Método no permitido." }, { Allow: "POST" });
  }
  if (!esMismoOrigen(req)) {
    return responder(res, 403, { ok: false, error: "Origen no permitido." });
  }
  const tipo = String(req.headers["content-type"] || "").toLowerCase();
  if (!tipo.startsWith("application/json")) {
    return responder(res, 415, { ok: false, error: "Formato no admitido." });
  }
  const longitud = Number(req.headers["content-length"] || 0);
  if (Number.isFinite(longitud) && longitud > MAX_CUERPO) {
    return responder(res, 413, { ok: false, error: "El mensaje es demasiado largo." });
  }

  let leido;
  try {
    leido = await leerCuerpo(req);
  } catch {
    return responder(res, 400, { ok: false, error: "No se pudo leer el mensaje." });
  }
  if (leido.grande) return responder(res, 413, { ok: false, error: "El mensaje es demasiado largo." });
  const cuerpo = leido.json;
  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) {
    return responder(res, 400, { ok: false, error: "Solicitud no válida." });
  }

  // Descarte silencioso de bots: campo trampa relleno o envío demasiado rápido.
  // La espera la mide el cliente (evita depender de la hora del visitante).
  const trampa = cuerpo.website === undefined || cuerpo.website === null ? "" : String(cuerpo.website).trim();
  const espera = Number(cuerpo._espera);
  if (trampa !== "" || !Number.isFinite(espera) || espera < ESPERA_MINIMA_MS) {
    return responder(res, 200, { ok: true });
  }

  const resultado = validar(cuerpo);
  if (resultado.errores) {
    return responder(res, 400, { ok: false, error: "Revisa los campos marcados.", campos: resultado.errores });
  }
  const datos = resultado.datos;

  // Filtro multiclase + heurísticas de sinsentido (antes de consumir cuota ni llamar a Resend).
  const analisis = analizarMensaje(datos);
  if (analisis.rechazar) {
    const errores = {
      sin_sentido: "El mensaje no parece un mensaje de contacto válido. Revisa el texto e inténtalo de nuevo.",
      inapropiado: "El mensaje contiene lenguaje inapropiado y no se ha enviado.",
      publicidad:
        "El mensaje se ha detectado como publicidad no solicitada y no se ha enviado. Si crees que es un error, cambia la redacción o inténtalo más tarde.",
      spam: "El mensaje se ha detectado como spam y no se ha enviado. Si crees que es un error, cambia la redacción o inténtalo más tarde.",
    };
    const motivo = analisis.sinSentido ? "sin_sentido" : analisis.clase;
    return responder(res, 422, { ok: false, error: errores[motivo] || errores.spam });
  }

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const para = (process.env.CONTACTO_PARA || "").trim();
  if (!apiKey || !para) {
    console.error("[contacto] Configuración incompleta: faltan RESEND_API_KEY o CONTACTO_PARA.");
    return responder(res, 503, {
      ok: false,
      error: "El envío de mensajes no está disponible ahora mismo. Inténtalo más tarde.",
    });
  }

  // Límite por persona: 3 mensajes por correo electrónico y día (más red de seguridad por IP).
  const ahora = Date.now();
  const claveCorreo = `correo:${datos.correo.toLowerCase()}`;
  const claveIp = `ip:${ipDe(req)}`;
  if (marcasRecientes(claveCorreo, VENTANA_CORREO_MS, ahora).length >= LIMITE_POR_CORREO) {
    return responder(
      res,
      429,
      { ok: false, error: "Has alcanzado el límite de 3 mensajes con este correo. Inténtalo de nuevo más tarde." },
      { "Retry-After": String(Math.ceil(VENTANA_CORREO_MS / 1000)) },
    );
  }
  if (marcasRecientes(claveIp, VENTANA_IP_MS, ahora).length >= LIMITE_POR_IP) {
    return responder(
      res,
      429,
      { ok: false, error: "Demasiados mensajes desde esta conexión. Espera unos minutos antes de volver a intentarlo." },
      { "Retry-After": String(Math.ceil(VENTANA_IP_MS / 1000)) },
    );
  }
  registrarEnvio(claveCorreo, ahora);
  registrarEnvio(claveIp, ahora);

  const remitente = (process.env.CONTACTO_REMITENTE || "").trim() || "Portfolio <onboarding@resend.dev>";
  const etiqueta = analisis.avisar ? "[Web][¿Spam?]" : "[Web]";
  const asunto = `${etiqueta} ${datos.asunto}`.slice(0, 160);
  const aviso = analisis.avisar
    ? `Aviso del filtro antispam: posible spam (probabilidad ${Math.round(analisis.probabilidad * 100)}%, clase ${analisis.clase}). Revísalo con cuidado.\n\n`
    : "";
  const texto = `${aviso}Nombre: ${datos.nombre}\nCorreo: ${datos.correo}\n\nMensaje:\n${datos.mensaje}`;

  try {
    const respuesta = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: remitente,
        to: [para],
        reply_to: datos.correo,
        subject: asunto,
        text: texto,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });
    if (!respuesta.ok) {
      console.error(`[contacto] Resend respondió con estado ${respuesta.status}.`);
      return responder(res, 502, {
        ok: false,
        error: "No se pudo enviar el mensaje. Inténtalo de nuevo dentro de unos minutos.",
      });
    }
    return responder(res, 200, { ok: true });
  } catch (error) {
    const motivo = error && error.name === "TimeoutError" ? "tiempo de espera agotado" : "error de red";
    console.error(`[contacto] Fallo al contactar con Resend: ${motivo}.`);
    return responder(res, 502, {
      ok: false,
      error: "No se pudo enviar el mensaje. Inténtalo de nuevo dentro de unos minutos.",
    });
  }
}
