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

import { createHmac, randomBytes } from "node:crypto";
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
const LIMITE_INTENTOS_IP = 30;
const MAX_CLAVES = 5000;

// Clasificador multiclase (TF-IDF + regresión logística, scripts/entrenar-modelo.py).
// `probabilidad` es la probabilidad de que el mensaje NO sea legítimo.
const UMBRAL_SPAM = 0.9; // a partir de aquí se rechaza el mensaje
const UMBRAL_AVISO = 0.6; // entre ambos umbrales se envía marcado como posible spam
const UMBRAL_INAPROPIADO = 0.7; // los insultos se rechazan antes: clase inapropiado con esta probabilidad
const UMBRAL_SIN_SENTIDO = 0.6; // probabilidad de la clase sin_sentido para rechazar

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN = { nombre: 2, mensaje: 10 };
const MAX = { nombre: 80, correo: 254, asunto: 120, mensaje: 3000 };

// Límites básicos en memoria por instancia (no son contadores globales distribuidos).
// Cada clave es un HMAC-SHA256 con una sal aleatoria: nunca guarda correos ni IPs en claro.
// Valor: { ventana, marcas: [{ t, id }] }, con la ventana propia de cada clave.
const envios = new Map();
const SAL_LIMITES = randomBytes(32);
let siguienteMarcaId = 1;

function claveLimite(texto) {
  return createHmac("sha256", SAL_LIMITES).update(texto).digest("hex");
}

// Normaliza un correo SOLO para contar envíos (nunca para el reply_to):
// minúsculas, sin "+etiqueta" en la parte local y, en Gmail, sin puntos y con
// googlemail.com unificado a gmail.com.
function normalizarCorreo(correo) {
  const limpio = String(correo || "").trim().toLowerCase();
  const arroba = limpio.lastIndexOf("@");
  if (arroba <= 0) return limpio;
  let local = limpio.slice(0, arroba);
  let dominio = limpio.slice(arroba + 1);
  const mas = local.indexOf("+");
  if (mas !== -1) local = local.slice(0, mas);
  if (dominio === "gmail.com" || dominio === "googlemail.com") {
    local = local.replace(/\./g, "");
    dominio = "gmail.com";
  }
  return `${local}@${dominio}`;
}

// Normaliza una IP para contar: IPv4 tal cual; IPv6 al prefijo /64 (expandiendo
// "::"); las IPv4 mapeadas (::ffff:1.2.3.4) cuentan como la IPv4.
function normalizarIp(ip) {
  let valor = String(ip || "").trim().toLowerCase();
  if (valor.startsWith("[") && valor.endsWith("]")) valor = valor.slice(1, -1);
  if (!valor.includes(":")) return valor;

  // Convierte una IPv4 embebida al final (p. ej. ::ffff:1.2.3.4) en dos grupos hex.
  const embebida = valor.match(/^(.*:)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (embebida) {
    const octetos = embebida[2].split(".").map(Number);
    if (octetos.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return valor;
    const alto = ((octetos[0] << 8) | octetos[1]).toString(16);
    const bajo = ((octetos[2] << 8) | octetos[3]).toString(16);
    valor = `${embebida[1]}${alto}:${bajo}`;
  }

  const partes = valor.split("::");
  if (partes.length > 2) return valor;
  const izquierda = partes[0] ? partes[0].split(":") : [];
  const derecha = partes.length === 2 && partes[1] ? partes[1].split(":") : [];
  let grupos;
  if (partes.length === 2) {
    const relleno = 8 - izquierda.length - derecha.length;
    if (relleno < 0) return valor;
    grupos = [...izquierda, ...new Array(relleno).fill("0"), ...derecha];
  } else {
    grupos = izquierda;
  }
  if (grupos.length !== 8 || grupos.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return valor;
  const numeros = grupos.map((g) => parseInt(g, 16));

  // IPv4 mapeada (::ffff:a.b.c.d): cuenta como la IPv4.
  if (numeros.slice(0, 5).every((n) => n === 0) && numeros[5] === 0xffff) {
    return [numeros[6] >> 8, numeros[6] & 0xff, numeros[7] >> 8, numeros[7] & 0xff].join(".");
  }
  const prefijo = numeros.slice(0, 4).map((n) => n.toString(16).padStart(4, "0"));
  return `${prefijo.join(":")}::/64`;
}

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

function correoValido(correo) {
  if (!RE_CORREO.test(correo)) return false;
  if (correo.includes("..")) return false;
  const arroba = correo.lastIndexOf("@");
  const local = correo.slice(0, arroba);
  return local.length > 0 && !local.startsWith(".") && !local.endsWith(".");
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
  else if (datos.correo.length > MAX.correo || !correoValido(datos.correo)) {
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

// Vocabulario (ES/EN, normalizado sin tildes y con límites de palabra) que evita
// rechazar ofertas de empleo legítimas o solicitudes de derechos de protección
// de datos cuando el modelo las confunde con spam o publicidad.
const RE_EMPLEO =
  /\b(?:vacantes?|vacanc(?:y|ies)|ofertas? (?:de empleo|de trabajo|laborales?)|contratos? (?:indefinidos?|temporales?|laborales?)|procesos? de seleccion|seleccion de personal|reclutador(?:a|as|es)?|recruiters?|recruitment|entrevistas? de trabajo|puestos? de|hiring|job openings?|job opportunit(?:y|ies)|job offers?|job positions?|open positions?)\b/;

const RE_PROTECCION_DATOS =
  /\b(?:rgpd|gdpr|proteccion de datos|supresion de (?:mis )?datos|eliminacion de (?:mis )?datos|derechos? de (?:acceso|rectificacion|supresion|oposicion|limitacion|portabilidad)|derecho al olvido|derechos arco|data protection|right to erasure|right of access|right to be forgotten|subject access request|delete my data)\b/;

// Insultos inequívocos (ES/EN): se rechazan aunque el modelo dude. Las palabrotas
// sueltas quedan fuera a propósito, porque aparecen en mensajes amables o quejas.
const RE_INSULTO =
  /\b(?:gilipollas|imbecil(?:es)?|subnormal(?:es)?|hij[oa]s? de (?:la gran )?puta|vete a la mierda|que te (?:jodan|follen)|come ?mierda|fuck you|go fuck yourself|asshole|motherfucker|son of a bitch)\b/;

function textoNormalizado(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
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

  // Excepción solo para spam/publicidad que en realidad es una oferta de empleo
  // o una solicitud RGPD/GDPR: se avisa, no se rechaza. Nunca para inapropiado
  // ni sin_sentido.
  const texto = textoNormalizado(`${asunto} ${mensaje}`);
  const excepcion =
    !sinSentido &&
    !RE_INSULTO.test(texto) &&
    (claseModelo === "spam" || claseModelo === "publicidad") &&
    (RE_EMPLEO.test(texto) || RE_PROTECCION_DATOS.test(texto));

  const insulto =
    RE_INSULTO.test(texto) || (claseModelo === "inapropiado" && (probs.inapropiado ?? 0) >= UMBRAL_INAPROPIADO);
  const rechazar = !excepcion && (sinSentido || insulto || probabilidad >= UMBRAL_SPAM);
  const avisar = excepcion || (!rechazar && probabilidad >= UMBRAL_AVISO);
  const redondear = (valor) => Math.round(valor * 1000) / 1000;
  const probabilidades = {};
  for (const clase of CLASES_MODELO) probabilidades[clase] = redondear(probs[clase]);
  return {
    clase: sinSentido ? "sin_sentido" : insulto ? "inapropiado" : claseModelo,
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

function asegurarRegistro(clave, ventana) {
  let registro = envios.get(clave);
  if (!registro) {
    registro = { ventana, marcas: [] };
    envios.set(clave, registro);
  }
  return registro;
}

function recortarClaves() {
  if (envios.size <= MAX_CLAVES) return;
  const orden = [];
  for (const [clave, registro] of envios) {
    let ultima = 0;
    for (const marca of registro.marcas) if (marca.t > ultima) ultima = marca.t;
    orden.push([clave, ultima]);
  }
  orden.sort((a, b) => a[1] - b[1]);
  const sobra = envios.size - MAX_CLAVES;
  for (let i = 0; i < sobra && i < orden.length; i++) envios.delete(orden[i][0]);
}

// Purga todas las marcas caducadas de todas las claves con la ventana propia de
// cada una: no se conserva nada más allá de su ventana.
function purgarCaducadas(ahora) {
  for (const [clave, registro] of envios) {
    const vigentes = registro.marcas.filter((marca) => ahora - marca.t < registro.ventana);
    if (vigentes.length === 0) envios.delete(clave);
    else registro.marcas = vigentes;
  }
  recortarClaves();
}

function marcasVigentes(clave, ventana, ahora) {
  const registro = envios.get(clave);
  if (!registro) return [];
  const vigentes = registro.marcas.filter((marca) => ahora - marca.t < ventana);
  if (vigentes.length === 0) envios.delete(clave);
  else registro.marcas = vigentes;
  return vigentes;
}

function crearMarca(ahora) {
  return { t: ahora, id: siguienteMarcaId++ };
}

function insertarMarca(clave, ventana, marca) {
  asegurarRegistro(clave, ventana).marcas.push(marca);
  recortarClaves();
}

function quitarMarca(clave, marca) {
  const registro = envios.get(clave);
  if (!registro) return;
  registro.marcas = registro.marcas.filter((actual) => actual.id !== marca.id);
  if (registro.marcas.length === 0) envios.delete(clave);
}

// Segundos reales hasta que caduque la marca vigente más antigua (mínimo 1).
function segundosReintento(marcas, ventana, ahora) {
  let masAntigua = Infinity;
  for (const marca of marcas) if (marca.t < masAntigua) masAntigua = marca.t;
  if (!Number.isFinite(masAntigua)) return 1;
  return Math.max(1, Math.ceil((masAntigua + ventana - ahora) / 1000));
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

  // Límite de intentos por IP: 30 peticiones cada 10 minutos, antes de leer el cuerpo.
  const ipNormalizada = normalizarIp(ipDe(req));
  const ahoraIntento = Date.now();
  purgarCaducadas(ahoraIntento);
  const claveIntento = `intento:${claveLimite(`intento:ip:${ipNormalizada}`)}`;
  const intentos = marcasVigentes(claveIntento, VENTANA_IP_MS, ahoraIntento);
  if (intentos.length >= LIMITE_INTENTOS_IP) {
    return responder(
      res,
      429,
      { ok: false, error: "Demasiados mensajes desde esta conexión. Espera unos minutos antes de volver a intentarlo." },
      { "Retry-After": String(segundosReintento(intentos, VENTANA_IP_MS, ahoraIntento)) },
    );
  }
  insertarMarca(claveIntento, VENTANA_IP_MS, crearMarca(ahoraIntento));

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
        "El mensaje se ha detectado como publicidad no solicitada y no se ha enviado. Si crees que es un error, cambia la redacción o escríbeme por LinkedIn.",
      spam: "El mensaje se ha detectado como spam y no se ha enviado. Si crees que es un error, cambia la redacción o escríbeme por LinkedIn.",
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
  // Las claves son HMAC: ni el correo ni la IP se guardan en claro.
  const ahora = Date.now();
  purgarCaducadas(ahora);
  const claveCorreo = `correo:${claveLimite(`correo:${normalizarCorreo(datos.correo)}`)}`;
  const claveIp = `ip:${claveLimite(`ip:${ipNormalizada}`)}`;
  const marcasCorreo = marcasVigentes(claveCorreo, VENTANA_CORREO_MS, ahora);
  if (marcasCorreo.length >= LIMITE_POR_CORREO) {
    return responder(
      res,
      429,
      { ok: false, error: "Has alcanzado el límite de 3 mensajes con este correo. Inténtalo de nuevo más tarde." },
      { "Retry-After": String(segundosReintento(marcasCorreo, VENTANA_CORREO_MS, ahora)) },
    );
  }
  const marcasIp = marcasVigentes(claveIp, VENTANA_IP_MS, ahora);
  if (marcasIp.length >= LIMITE_POR_IP) {
    return responder(
      res,
      429,
      { ok: false, error: "Demasiados mensajes desde esta conexión. Espera unos minutos antes de volver a intentarlo." },
      { "Retry-After": String(segundosReintento(marcasIp, VENTANA_IP_MS, ahora)) },
    );
  }
  // La marca se registra antes del await para que las peticiones simultáneas
  // no se salten el límite; si Resend falla se retira exactamente esta marca.
  const marca = crearMarca(ahora);
  insertarMarca(claveCorreo, VENTANA_CORREO_MS, marca);
  insertarMarca(claveIp, VENTANA_IP_MS, marca);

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
      quitarMarca(claveCorreo, marca);
      quitarMarca(claveIp, marca);
      console.error(`[contacto] Resend respondió con estado ${respuesta.status}.`);
      return responder(res, 502, {
        ok: false,
        error: "No se pudo enviar el mensaje. Inténtalo de nuevo dentro de unos minutos.",
      });
    }
    return responder(res, 200, { ok: true });
  } catch (error) {
    quitarMarca(claveCorreo, marca);
    quitarMarca(claveIp, marca);
    const motivo = error && error.name === "TimeoutError" ? "tiempo de espera agotado" : "error de red";
    console.error(`[contacto] Fallo al contactar con Resend: ${motivo}.`);
    return responder(res, 502, {
      ok: false,
      error: "No se pudo enviar el mensaje. Inténtalo de nuevo dentro de unos minutos.",
    });
  }
}
