// Likes de proyectos: uno por navegador. Guarda los votos en Upstash Redis (Vercel → Storage).
// GET  /api/likes?ids=a,b  -> { conteos: { a: 3, b: 0 }, mios: ["a"] }
// POST /api/likes { id, accion: "dar" | "quitar" } -> { id, total, mio }
import { createHash, randomUUID } from "node:crypto";

const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ID_VALIDO = /^[a-z0-9-]{1,80}$/;

async function redis(comandos) {
  const r = await fetch(`${URL_REDIS}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(comandos),
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  return (await r.json()).map((x) => x.result);
}

function leerCookie(req, nombre) {
  const c = req.headers.cookie || "";
  const m = c.match(new RegExp(`(?:^|; )${nombre}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_REDIS || !TOKEN) return res.status(503).json({ error: "Sin base de datos" });

  let visitante = leerCookie(req, "vid");
  if (!visitante || !/^[a-f0-9-]{36}$/.test(visitante)) {
    visitante = randomUUID();
    res.setHeader("Set-Cookie", `vid=${visitante}; Path=/; Max-Age=63072000; HttpOnly; Secure; SameSite=Lax`);
  }
  // Huella anónima (no se guarda la IP, solo un resumen irreversible) para evitar votos repetidos borrando cookies
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const huella = createHash("sha256").update(`${ip}|${req.headers["user-agent"] || ""}|portfolio`).digest("hex").slice(0, 32);

  try {
    if (req.method === "GET") {
      const ids = String(req.query.ids || "").split(",").filter((i) => ID_VALIDO.test(i)).slice(0, 30);
      if (!ids.length) return res.json({ conteos: {}, mios: [] });
      const r = await redis(ids.flatMap((id) => [["SCARD", `likes:${id}`], ["SISMEMBER", `likes:${id}`, visitante]]));
      const conteos = {}, mios = [];
      ids.forEach((id, k) => { conteos[id] = r[2 * k] || 0; if (r[2 * k + 1]) mios.push(id); });
      return res.json({ conteos, mios });
    }
    if (req.method === "POST") {
      const cuerpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const { id, accion } = cuerpo;
      if (!ID_VALIDO.test(id || "")) return res.status(400).json({ error: "id no válido" });
      const clave = `likes:${id}`, claveH = `likes:${id}:h`;
      if (accion === "quitar") {
        const [quitado] = await redis([["SREM", clave, visitante]]);
        if (quitado) await redis([["SREM", claveH, huella]]);
      } else {
        const [yaMio, yaHuella] = await redis([["SISMEMBER", clave, visitante], ["SISMEMBER", claveH, huella]]);
        if (!yaMio && !yaHuella) await redis([["SADD", clave, visitante], ["SADD", claveH, huella]]);
      }
      const [total, mio] = await redis([["SCARD", clave], ["SISMEMBER", clave, visitante]]);
      return res.json({ id, total, mio: !!mio });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  } catch {
    return res.status(500).json({ error: "No se pudo guardar el voto" });
  }
}
