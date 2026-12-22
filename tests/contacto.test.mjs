// Pruebas de api/contacto.js sin red y sin tocar variables de entorno reales.
// Ejecutar con: npm test

import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import handler, { analizarMensaje } from "../api/contacto.js";

const ENV = { RESEND_API_KEY: "re_clave_de_prueba", CONTACTO_PARA: "destino@example.com" };
let contadorIp = 0;
const ipUnica = () => `203.0.113.${++contadorIp}`;
let contadorCorreo = 0;
const correoUnico = () => `ana${++contadorCorreo}@example.com`;

function conEntorno(vars, fn) {
  const previos = {};
  for (const clave of Object.keys(vars)) {
    previos[clave] = process.env[clave];
    if (vars[clave] === undefined) delete process.env[clave];
    else process.env[clave] = vars[clave];
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const clave of Object.keys(vars)) {
        if (previos[clave] === undefined) delete process.env[clave];
        else process.env[clave] = previos[clave];
      }
    });
}

function conFetchFalso(impl, fn) {
  const original = globalThis.fetch;
  const llamadas = [];
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url: String(url), opciones });
    return impl(url, opciones, llamadas.length);
  };
  return Promise.resolve()
    .then(() => fn(llamadas))
    .finally(() => {
      globalThis.fetch = original;
    });
}

function conErroresCapturados(fn) {
  const original = console.error;
  const mensajes = [];
  console.error = (...args) => {
    mensajes.push(args.map(String).join(" "));
  };
  return Promise.resolve()
    .then(() => fn(mensajes))
    .finally(() => {
      console.error = original;
    });
}

function conReloj(fn) {
  const original = Date.now;
  let ahora = original() + 30 * 24 * 60 * 60 * 1000;
  Date.now = () => ahora;
  const avanzar = (ms) => {
    ahora += ms;
  };
  return Promise.resolve()
    .then(() => fn(avanzar))
    .finally(() => {
      Date.now = original;
    });
}

const respuestaResendOk = () =>
  new Response(JSON.stringify({ id: "correo-de-prueba" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

function crearPeticion({ method = "POST", headers = {}, body, rawBody } = {}) {
  const texto = rawBody !== undefined ? rawBody : body === undefined ? "" : JSON.stringify(body);
  const req = Readable.from(texto ? [Buffer.from(texto, "utf8")] : []);
  req.method = method;
  req.headers = {
    host: "localhost:4321",
    "content-type": "application/json",
    "content-length": String(Buffer.byteLength(texto)),
    "x-forwarded-for": ipUnica(),
    ...headers,
  };
  return req;
}

function crearRespuesta() {
  return {
    statusCode: 0,
    headers: {},
    body: "",
    setHeader(clave, valor) {
      this.headers[clave.toLowerCase()] = valor;
    },
    end(trozo = "") {
      this.body += trozo;
    },
  };
}

async function invocar(opciones = {}) {
  const req = crearPeticion(opciones);
  if (opciones.reqBody !== undefined) req.body = opciones.reqBody;
  const res = crearRespuesta();
  await handler(req, res);
  return { res, status: res.statusCode, headers: res.headers, json: res.body ? JSON.parse(res.body) : null };
}

function datosValidos(extra = {}) {
  return {
    nombre: "Ana Pérez",
    correo: correoUnico(),
    asunto: "Consulta sobre medición",
    mensaje: "Hola, me interesa tu perfil y quería comentarte una idea.",
    website: "",
    _espera: 5000,
    ...extra,
  };
}

test("rechaza métodos distintos de POST", async () => {
  const r = await invocar({ method: "GET" });
  assert.equal(r.status, 405);
  assert.equal(r.headers.allow, "POST");
  assert.equal(r.json.ok, false);
});

test("rechaza peticiones de otro origen", async () => {
  const ajeno = await invocar({ headers: { origin: "https://mal.example" }, body: datosValidos() });
  assert.equal(ajeno.status, 403);
  const cruzado = await invocar({ headers: { "sec-fetch-site": "cross-site" }, body: datosValidos() });
  assert.equal(cruzado.status, 403);
  const roto = await invocar({ headers: { origin: "no-es-url" }, body: datosValidos() });
  assert.equal(roto.status, 403);
});

test("acepta el mismo origen (Origin y Sec-Fetch-Site iguales al host)", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const r = await invocar({
        headers: { origin: "http://localhost:4321", "sec-fetch-site": "same-origin" },
        body: datosValidos(),
      });
      assert.equal(r.status, 200);
      assert.equal(llamadas.length, 1);
    }),
  );
});

test("exige Content-Type application/json", async () => {
  const r = await invocar({ headers: { "content-type": "text/plain" }, body: datosValidos() });
  assert.equal(r.status, 415);
  assert.equal(r.json.ok, false);
});

test("rechaza JSON inválido y cuerpos que no son objetos", async () => {
  const invalido = await invocar({ rawBody: "{no es json" });
  assert.equal(invalido.status, 400);
  const lista = await invocar({ rawBody: "[1,2,3]" });
  assert.equal(lista.status, 400);
  const nulo = await invocar({ rawBody: "null" });
  assert.equal(nulo.status, 400);
});

test("rechaza cuerpos demasiado grandes por cabecera o por tamaño real", async () => {
  const porCabecera = await invocar({
    headers: { "content-length": "99999" },
    body: datosValidos(),
  });
  assert.equal(porCabecera.status, 413);
  const porStream = await invocar({ rawBody: "x".repeat(17000) });
  assert.equal(porStream.status, 413);
});

test("valida los campos obligatorios en servidor", async () => {
  const vacio = await invocar({ body: { website: "", _espera: 5000 } });
  assert.equal(vacio.status, 400);
  assert.deepEqual(Object.keys(vacio.json.campos).sort(), ["asunto", "correo", "mensaje", "nombre"]);
  assert.equal(vacio.json.campos.nombre, "Escribe tu nombre.");
  assert.equal(vacio.json.campos.correo, "Escribe tu correo electrónico.");
  assert.equal(vacio.json.campos.asunto, "Escribe un asunto.");
  assert.equal(vacio.json.campos.mensaje, "Escribe un mensaje.");

  const malCorreo = await invocar({ body: datosValidos({ correo: "ana@sin-dominio" }) });
  assert.equal(malCorreo.status, 400);
  assert.equal(malCorreo.json.campos.correo, "Escribe un correo electrónico válido.");

  const corto = await invocar({ body: datosValidos({ nombre: "A", mensaje: "corto" }) });
  assert.equal(corto.status, 400);
  assert.equal(corto.json.campos.nombre, "El nombre debe tener al menos 2 caracteres.");
  assert.equal(corto.json.campos.mensaje, "El mensaje debe tener al menos 10 caracteres.");

  const noTexto = await invocar({ body: { nombre: 123, correo: [], asunto: {}, mensaje: null, website: "", _espera: 5000 } });
  assert.equal(noTexto.status, 400);
  assert.equal(Object.keys(noTexto.json.campos).length, 4);
});

test("aplica los límites máximos de longitud", async () => {
  const r = await invocar({
    body: datosValidos({ nombre: "n".repeat(81), correo: `${"a".repeat(250)}@x.com`, asunto: "a".repeat(121), mensaje: "m".repeat(3001) }),
  });
  assert.equal(r.status, 400);
  assert.equal(r.json.campos.nombre, "El nombre no puede superar los 80 caracteres.");
  assert.equal(r.json.campos.correo, "Escribe un correo electrónico válido.");
  assert.equal(r.json.campos.asunto, "El asunto no puede superar los 120 caracteres.");
  assert.equal(r.json.campos.mensaje, "El mensaje no puede superar los 3000 caracteres.");

  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const nombreBorde = "Nombre con vocales ".repeat(5).slice(0, 80);
      const asuntoBorde = "Consulta sobre medicion y analitica de datos ".repeat(4).slice(0, 120);
      const mensajeBorde = Array.from({ length: 170 }, (_, i) => `palabra${i} ejemplo${i}`).join(" ").slice(0, 3000);
      assert.equal(mensajeBorde.length, 3000);
      const borde = await invocar({ body: datosValidos({ nombre: nombreBorde, asunto: asuntoBorde, mensaje: mensajeBorde }) });
      assert.equal(borde.status, 200);
      assert.equal(llamadas.length, 1);
    }),
  );
});

test("descarta en silencio el spam (campo trampa o envío demasiado rápido)", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const trampa = await invocar({ body: datosValidos({ website: "https://spam.example" }) });
      assert.equal(trampa.status, 200);
      assert.equal(trampa.json.ok, true);
      const rapido = await invocar({ body: datosValidos({ _espera: 100 }) });
      assert.equal(rapido.status, 200);
      assert.equal(rapido.json.ok, true);
      const sinEspera = await invocar({ body: datosValidos({ _espera: undefined }) });
      assert.equal(sinEspera.status, 200);
      assert.equal(sinEspera.json.ok, true);
      assert.equal(llamadas.length, 0);
      // Un envío legítimo con la misma IP no queda bloqueado por los descartes.
      const bueno = await invocar({ body: datosValidos() });
      assert.equal(bueno.status, 200);
      assert.equal(llamadas.length, 1);
    }),
  );
});

test("responde 503 si falta configuración del servidor", async () => {
  await conErroresCapturados(async (mensajes) => {
    await conFetchFalso(respuestaResendOk, async (llamadas) => {
      await conEntorno({ RESEND_API_KEY: undefined, CONTACTO_PARA: undefined }, async () => {
        const r = await invocar({ body: datosValidos() });
        assert.equal(r.status, 503);
        assert.equal(r.json.ok, false);
        assert.match(r.json.error, /no está disponible/i);
        assert.equal(llamadas.length, 0);
        assert.ok(mensajes.length >= 1);
        assert.ok(!mensajes.join(" ").includes("ana@example.com"));
      });
    });
  });
});

test("envía el correo con asunto, cuerpo, reply_to y cabeceras correctas", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const r = await invocar({ body: datosValidos({ correo: "ana@example.com" }) });
      assert.equal(r.status, 200);
      assert.deepEqual(r.json, { ok: true });
      assert.equal(r.headers["content-type"], "application/json; charset=utf-8");
      assert.equal(r.headers["cache-control"], "no-store");
      assert.equal(r.headers["x-content-type-options"], "nosniff");
      assert.equal(r.headers["access-control-allow-origin"], undefined);

      assert.equal(llamadas.length, 1);
      const { url, opciones } = llamadas[0];
      assert.equal(url, "https://api.resend.com/emails");
      assert.equal(opciones.method, "POST");
      assert.equal(opciones.headers.Authorization, "Bearer re_clave_de_prueba");
      assert.equal(opciones.headers["Content-Type"], "application/json");
      assert.ok(opciones.signal instanceof AbortSignal);

      const cuerpo = JSON.parse(opciones.body);
      assert.equal(cuerpo.from, "Portfolio <onboarding@resend.dev>");
      assert.deepEqual(cuerpo.to, ["destino@example.com"]);
      assert.equal(cuerpo.reply_to, "ana@example.com");
      assert.equal(cuerpo.subject, "[Web] Consulta sobre medición");
      assert.equal(
        cuerpo.text,
        "Nombre: Ana Pérez\nCorreo: ana@example.com\n\nMensaje:\nHola, me interesa tu perfil y quería comentarte una idea.",
      );
    }),
  );
});

test("usa CONTACTO_REMITENTE si está definido y limpia saltos de línea en asunto y nombre", async () => {
  await conEntorno({ ...ENV, CONTACTO_REMITENTE: "Web <contacto@midominio.com>" }, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const r = await invocar({
        body: datosValidos({
          nombre: "Ana\r\nPérez",
          correo: "ana@example.com",
          asunto: "Consulta\r\nBcc: otro@example.com",
          mensaje: "Línea 1\r\nLínea 2 con longitud suficiente.",
        }),
      });
      assert.equal(r.status, 200);
      const cuerpo = JSON.parse(llamadas[0].opciones.body);
      assert.equal(cuerpo.from, "Web <contacto@midominio.com>");
      assert.equal(cuerpo.subject, "[Web] Consulta Bcc: otro@example.com");
      assert.ok(!/[\r\n]/.test(cuerpo.subject));
      assert.equal(cuerpo.reply_to, "ana@example.com");
      assert.match(cuerpo.text, /^Nombre: Ana Pérez\nCorreo: ana@example\.com\n\nMensaje:\nLínea 1\nLínea 2 con longitud suficiente\.$/);
    }),
  );
});

test("funciona con el cuerpo ya parseado por Vercel (req.body objeto)", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const r = await invocar({ rawBody: "", reqBody: datosValidos() });
      assert.equal(r.status, 200);
      assert.equal(llamadas.length, 1);
    }),
  );
});

test("gestiona errores de Resend sin filtrar datos personales en los logs", async () => {
  await conErroresCapturados(async (mensajes) => {
    await conEntorno(ENV, () =>
      conFetchFalso(
        () => new Response(JSON.stringify({ message: "invalid api key" }), { status: 500 }),
        async () => {
          const r = await invocar({ body: datosValidos({ nombre: "Nombre Secreto", correo: "secreto@example.com", mensaje: "Mensaje confidencial de prueba." }) });
          assert.equal(r.status, 502);
          assert.equal(r.json.ok, false);
          assert.match(r.json.error, /No se pudo enviar el mensaje/);
          const registro = mensajes.join("\n");
          assert.match(registro, /Resend respondió con estado 500/);
          assert.ok(!registro.includes("secreto@example.com"));
          assert.ok(!registro.includes("Nombre Secreto"));
          assert.ok(!registro.includes("Mensaje confidencial"));
          assert.ok(!registro.includes("re_clave_de_prueba"));
        },
      ),
    );

    await conEntorno(ENV, () =>
      conFetchFalso(
        async () => {
          throw new TypeError("red caída");
        },
        async () => {
          const r = await invocar({ body: datosValidos() });
          assert.equal(r.status, 502);
          assert.equal(r.json.ok, false);
        },
      ),
    );

    await conEntorno(ENV, () =>
      conFetchFalso(
        async () => {
          const error = new Error("timeout");
          error.name = "TimeoutError";
          throw error;
        },
        async () => {
          const r = await invocar({ body: datosValidos() });
          assert.equal(r.status, 502);
          assert.equal(r.json.ok, false);
        },
      ),
    );
    assert.ok(mensajes.some((m) => m.includes("tiempo de espera agotado")));
    assert.ok(!mensajes.join("\n").includes("re_clave_de_prueba"));
  });
});

test("el clasificador multiclase acepta mensajes legítimos variados (ES/EN)", () => {
  const legitimos = [
    "Hola Javier, he visto tu portfolio y me gustaría hablar contigo sobre una oportunidad de analista de datos.",
    "Buenas, soy estudiante y tengo una duda sobre tu artículo de correlación y causalidad.",
    "Buenos días, organizamos un webinar de analítica y nos gustaría contar contigo como ponente.",
    "Hola, quería preguntarte por el máster en ciencia de datos y por tu experiencia.",
    "Buenas, somos una empresa de tecnología y buscamos un analista de datos para nuestro equipo.",
    "Trabajo en una agencia de marketing y me gustaría preguntarte por tu experiencia midiendo campañas.",
    "Hola Javier, ¿das formación a equipos de marketing? Nuestra empresa está interesada.",
    "Hi Javier, I came across your portfolio and would love to discuss a data analyst role at our company.",
    "Hello, I'm a student working on my thesis about causal inference and I have a quick question about your article.",
    "Hi, we're looking for a measurement consultant for a project next quarter. Would you be open to a call?",
  ];
  for (const mensaje of legitimos) {
    const analisis = analizarMensaje({ asunto: "Consulta", mensaje });
    assert.equal(analisis.clase, "legit", mensaje);
    assert.equal(analisis.rechazar, false, mensaje);
    assert.equal(analisis.avisar, false, mensaje);
    assert.ok(analisis.probabilidad < 0.6, `${analisis.probabilidad} · ${mensaje}`);
    const suma = Object.values(analisis.probabilidades).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(suma - 1) <= 0.003, `probabilidades suman ${suma}`);
  }
});

test("el clasificador detecta spam, publicidad, inapropiado y sinsentido", () => {
  const spam = analizarMensaje({
    asunto: "Oferta",
    mensaje: "Gana dinero fácil desde casa con criptomonedas, visita nuestro sitio web y solicita tu bono.",
  });
  assert.equal(spam.clase, "spam");
  assert.equal(spam.rechazar, true);
  assert.equal(spam.sinSentido, false);
  assert.ok(spam.probabilidad >= 0.9);

  const publicidad = analizarMensaje({
    asunto: "Servicios",
    mensaje: "Hola, ofrezco servicios de marketing digital y posicionamiento SEO para tu web.",
  });
  assert.equal(publicidad.clase, "publicidad");
  assert.equal(publicidad.rechazar, true);
  assert.equal(publicidad.sinSentido, false);
  assert.ok(publicidad.probabilidad >= 0.9);

  const inapropiado = analizarMensaje({
    asunto: "Hola",
    mensaje: "Eres un imbécil, tu web es una basura.",
  });
  assert.equal(inapropiado.clase, "inapropiado");
  assert.equal(inapropiado.rechazar, true);
  assert.equal(inapropiado.sinSentido, false);
  assert.ok(inapropiado.probabilidad >= 0.9);

  const sinsentido = [
    "asdasd qwerty xdxd jjjj asdfasdf",
    "aaaaaaaaaaaaaaaaaaaa",
    "xdxd xdxd xdxd xdxd xdxd",
    "Hola, quería preguntarte una cosa.",
    "Hola Javier, te escribo porque",
    "mesa silla lámpara coche lluvia",
  ];
  for (const mensaje of sinsentido) {
    const analisis = analizarMensaje({ asunto: "Hola", mensaje });
    assert.equal(analisis.sinSentido, true, mensaje);
    assert.equal(analisis.rechazar, true, mensaje);
    assert.equal(analisis.clase, "sin_sentido", mensaje);
  }
});

test("un mensaje dudoso se marca como posible spam sin rechazarse", () => {
  const dudoso = analizarMensaje({
    asunto: "Servicios",
    mensaje: "Hola, soy diseñador web y me gustaría enseñarte mi portfolio por si te interesa trabajar conmigo.",
  });
  assert.equal(dudoso.clase, "publicidad");
  assert.equal(dudoso.sinSentido, false);
  assert.equal(dudoso.rechazar, false);
  assert.equal(dudoso.avisar, true);
  assert.ok(dudoso.probabilidad >= 0.6 && dudoso.probabilidad < 0.9);
});

test("rechaza spam, publicidad, inapropiado y sinsentido con 422 sin llamar a Resend", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const spam = await invocar({
        body: datosValidos({
          asunto: "Oferta",
          mensaje: "Gana dinero fácil desde casa con criptomonedas, visita nuestro sitio web y solicita tu bono.",
        }),
      });
      assert.equal(spam.status, 422);
      assert.equal(spam.json.ok, false);
      assert.match(spam.json.error, /spam/i);

      const publicidad = await invocar({
        body: datosValidos({
          asunto: "Servicios",
          mensaje: "Hola, ofrezco servicios de marketing digital y posicionamiento SEO para tu web.",
        }),
      });
      assert.equal(publicidad.status, 422);
      assert.match(publicidad.json.error, /publicidad no solicitada/i);

      const inapropiado = await invocar({
        body: datosValidos({ asunto: "Hola", mensaje: "Eres un imbécil, tu web es una basura." }),
      });
      assert.equal(inapropiado.status, 422);
      assert.match(inapropiado.json.error, /lenguaje inapropiado/i);

      for (const mensaje of ["asdasd qwerty xdxd jjjj asdfasdf", "Hola, quería preguntarte una cosa.", "Hola Javier, te escribo porque"]) {
        const sinsentido = await invocar({ body: datosValidos({ mensaje }) });
        assert.equal(sinsentido.status, 422, mensaje);
        assert.match(sinsentido.json.error, /no parece un mensaje/i);
      }
      assert.equal(llamadas.length, 0);
    }),
  );
});

test("envía marcado como posible spam si la probabilidad es media", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const r = await invocar({
        body: datosValidos({
          asunto: "Servicios",
          mensaje: "Hola, soy diseñador web y me gustaría enseñarte mi portfolio por si te interesa trabajar conmigo.",
        }),
      });
      assert.equal(r.status, 200);
      const cuerpo = JSON.parse(llamadas[0].opciones.body);
      assert.equal(cuerpo.subject, "[Web][¿Spam?] Servicios");
      assert.match(cuerpo.text, /^Aviso del filtro antispam: posible spam/);
    }),
  );
});

test("limita a 3 mensajes por correo electrónico aunque cambie la IP", async () => {
  const correo = "limite@example.com";
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      for (let i = 0; i < 3; i++) {
        const r = await invocar({ headers: { "x-forwarded-for": ipUnica() }, body: datosValidos({ correo }) });
        assert.equal(r.status, 200, `envío ${i + 1}`);
      }
      const bloqueado = await invocar({ headers: { "x-forwarded-for": ipUnica() }, body: datosValidos({ correo }) });
      assert.equal(bloqueado.status, 429);
      assert.equal(bloqueado.headers["retry-after"], "86400");
      assert.match(bloqueado.json.error, /límite de 3 mensajes/i);
      assert.equal(llamadas.length, 3);

      const otroCorreo = await invocar({ headers: { "x-forwarded-for": ipUnica() }, body: datosValidos({ correo: correoUnico() }) });
      assert.equal(otroCorreo.status, 200);
      assert.equal(llamadas.length, 4);
    }),
  );
});

test("la misma IP no puede enviar más de 10 mensajes en 10 minutos aunque cambie el correo", async () => {
  const ip = ipUnica();
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      for (let i = 0; i < 10; i++) {
        const r = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) });
        assert.equal(r.status, 200, `envío ${i + 1}`);
      }
      const bloqueado = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) });
      assert.equal(bloqueado.status, 429);
      assert.equal(bloqueado.headers["retry-after"], "600");
      assert.match(bloqueado.json.error, /Demasiados mensajes/i);
      assert.equal(llamadas.length, 10);
    }),
  );
});

test("los envíos inválidos o rechazados por spam no consumen cuota", async () => {
  const ip = ipUnica();
  const correo = "cuota@example.com";
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      for (let i = 0; i < 5; i++) {
        const invalido = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo, mensaje: "mal" }) });
        assert.equal(invalido.status, 400);
        const spam = await invocar({
          headers: { "x-forwarded-for": ip },
          body: datosValidos({
            correo,
            asunto: "Oferta",
            mensaje: "Gana dinero fácil desde casa con criptomonedas, visita nuestro sitio web y solicita tu bono.",
          }),
        });
        assert.equal(spam.status, 422);
      }
      for (let i = 0; i < 3; i++) {
        const bueno = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo }) });
        assert.equal(bueno.status, 200, `envío válido ${i + 1}`);
      }
      assert.equal(llamadas.length, 3);
    }),
  );
});

test("cuenta los alias con + como el mismo correo sin cambiar el reply_to", async () => {
  const usuario = `alias${++contadorCorreo}`;
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const variantes = [`${usuario}+uno@example.com`, `${usuario}@example.com`, `${usuario}+DOS@example.com`];
      for (const correo of variantes) {
        const r = await invocar({ body: datosValidos({ correo }) });
        assert.equal(r.status, 200, correo);
      }
      assert.equal(JSON.parse(llamadas[0].opciones.body).reply_to, variantes[0]);
      const bloqueado = await invocar({ body: datosValidos({ correo: `${usuario}@example.com` }) });
      assert.equal(bloqueado.status, 429);
      assert.match(bloqueado.json.error, /límite de 3 mensajes/i);
      assert.equal(llamadas.length, 3);
    }),
  );
});

test("cuenta los puntos y googlemail.com de Gmail como el mismo correo", async () => {
  const local = `gmail${++contadorCorreo}`;
  const punteado = local.split("").join(".");
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const variantes = [
        `${punteado}@gmail.com`,
        `${local}+promo@googlemail.com`,
        `${local.toUpperCase()}@GMail.com`,
      ];
      for (const correo of variantes) {
        const r = await invocar({ body: datosValidos({ correo }) });
        assert.equal(r.status, 200, correo);
      }
      const bloqueado = await invocar({ body: datosValidos({ correo: `${local}@gmail.com` }) });
      assert.equal(bloqueado.status, 429);
      assert.match(bloqueado.json.error, /límite de 3 mensajes/i);
      assert.equal(llamadas.length, 3);
    }),
  );
});

test("cuenta IPv6 por prefijo /64 aunque cambie el resto de la dirección", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const mismas64 = [
        "2001:db8:abcd:12::1",
        "2001:db8:abcd:12:ffff:eeee:dddd:cccc",
        "2001:db8:abcd:0012:0:0:0:1",
      ];
      for (let i = 0; i < 10; i++) {
        const r = await invocar({
          headers: { "x-forwarded-for": mismas64[i % mismas64.length] },
          body: datosValidos({ correo: correoUnico() }),
        });
        assert.equal(r.status, 200, `envío ${i + 1}`);
      }
      const bloqueado = await invocar({
        headers: { "x-forwarded-for": "2001:db8:abcd:12::99" },
        body: datosValidos({ correo: correoUnico() }),
      });
      assert.equal(bloqueado.status, 429);
      assert.match(bloqueado.json.error, /Demasiados mensajes/i);
      const otraSubred = await invocar({
        headers: { "x-forwarded-for": "2001:db8:abcd:13::1" },
        body: datosValidos({ correo: correoUnico() }),
      });
      assert.equal(otraSubred.status, 200);
      assert.equal(llamadas.length, 11);
    }),
  );
});

test("cuenta ::ffff:1.2.3.4 como la IPv4 1.2.3.4", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      for (let i = 0; i < 10; i++) {
        const ip = i % 2 === 0 ? "192.0.2.44" : "::ffff:192.0.2.44";
        const r = await invocar({
          headers: { "x-forwarded-for": ip },
          body: datosValidos({ correo: correoUnico() }),
        });
        assert.equal(r.status, 200, `envío ${i + 1}`);
      }
      const bloqueado = await invocar({
        headers: { "x-forwarded-for": "::FFFF:192.0.2.44" },
        body: datosValidos({ correo: correoUnico() }),
      });
      assert.equal(bloqueado.status, 429);
      assert.match(bloqueado.json.error, /Demasiados mensajes/i);
      const otra = await invocar({
        headers: { "x-forwarded-for": "192.0.2.45" },
        body: datosValidos({ correo: correoUnico() }),
      });
      assert.equal(otra.status, 200);
      assert.equal(llamadas.length, 11);
    }),
  );
});

test("devuelve la cuota de correo e IP si Resend falla", async () => {
  await conErroresCapturados(async () => {
    await conEntorno(ENV, () => {
      let enviados = 0;
      return conFetchFalso(
        async () => {
          enviados += 1;
          if (enviados <= 3) return new Response(JSON.stringify({ message: "fallo" }), { status: 500 });
          return respuestaResendOk();
        },
        async (llamadas) => {
          const correo = `devolucion${++contadorCorreo}@example.com`;
          for (let i = 0; i < 3; i++) {
            const r = await invocar({ headers: { "x-forwarded-for": ipUnica() }, body: datosValidos({ correo }) });
            assert.equal(r.status, 502, `fallo ${i + 1}`);
          }
          const despues = await invocar({ headers: { "x-forwarded-for": ipUnica() }, body: datosValidos({ correo }) });
          assert.equal(despues.status, 200);
          assert.equal(llamadas.length, 4);
        },
      );
    });

    await conEntorno(ENV, () => {
      let enviados = 0;
      const ip = "198.51.100.23";
      return conFetchFalso(
        async () => {
          enviados += 1;
          if (enviados <= 10) return new Response(JSON.stringify({ message: "fallo" }), { status: 500 });
          return respuestaResendOk();
        },
        async (llamadas) => {
          for (let i = 0; i < 10; i++) {
            const r = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) });
            assert.equal(r.status, 502, `fallo IP ${i + 1}`);
          }
          const despues = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) });
          assert.equal(despues.status, 200);
          assert.equal(llamadas.length, 11);
        },
      );
    });
  });
});

test("al fallar Resend se retira solo la marca de esa petición", async () => {
  await conErroresCapturados(async () => {
    await conEntorno(ENV, () =>
      conReloj(async (avanzar) => {
        await conFetchFalso(
          async (url, opciones, numero) => {
            if (numero === 3) return new Response(JSON.stringify({ message: "fallo" }), { status: 500 });
            return respuestaResendOk();
          },
          async (llamadas) => {
            const correo = `marca${++contadorCorreo}@example.com`;
            const ip = () => ({ "x-forwarded-for": ipUnica() });
            assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 200);
            avanzar(5000);
            assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 200);
            avanzar(5000);
            assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 502);
            avanzar(5000);
            // La fallida de t=10000 se retiró: aún cabe un tercer envío válido.
            assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 200);
            const bloqueado = await invocar({ headers: ip(), body: datosValidos({ correo }) });
            assert.equal(bloqueado.status, 429);
            // Marcas vigentes: t=0, t=5000 y t=15000; la más antigua sigue siendo la de t=0.
            assert.equal(bloqueado.headers["retry-after"], "86385");
            assert.equal(llamadas.length, 4);
          },
        );
      }),
    );
  });
});

test("Retry-After es entero, mínimo 1 y refleja la caducidad de la marca más antigua", async () => {
  await conEntorno(ENV, () =>
    conReloj(async (avanzar) => {
      await conFetchFalso(respuestaResendOk, async () => {
        const correo = `retry${++contadorCorreo}@example.com`;
        const ip = () => ({ "x-forwarded-for": ipUnica() });
        assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 200);
        assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 200);
        avanzar(5000);
        assert.equal((await invocar({ headers: ip(), body: datosValidos({ correo }) })).status, 200);

        const primero = await invocar({ headers: ip(), body: datosValidos({ correo }) });
        assert.equal(primero.status, 429);
        assert.equal(primero.headers["retry-after"], "86395");
        assert.match(primero.headers["retry-after"], /^\d+$/);

        avanzar(5000);
        const segundo = await invocar({ headers: ip(), body: datosValidos({ correo }) });
        assert.equal(segundo.status, 429);
        assert.equal(segundo.headers["retry-after"], "86390");

        // Cuando queda medio segundo para que caduque la marca más antigua, el mínimo es 1.
        avanzar(86390000 - 500);
        const casi = await invocar({ headers: ip(), body: datosValidos({ correo }) });
        assert.equal(casi.status, 429);
        assert.equal(casi.headers["retry-after"], "1");

        // Pasada la ventana, las marcas caducadas se purgan y la cuota se libera.
        avanzar(600);
        const libre = await invocar({ headers: ip(), body: datosValidos({ correo }) });
        assert.equal(libre.status, 200);
      });
    }),
  );
});

test("limita los intentos por IP a 30 cada 10 minutos antes de leer el cuerpo", async () => {
  await conEntorno(ENV, () =>
    conReloj(async (avanzar) => {
      await conFetchFalso(respuestaResendOk, async (llamadas) => {
        const ip = "198.51.100.77";
        const intento = () => invocar({ headers: { "x-forwarded-for": ip }, rawBody: "{no es json" });
        for (let i = 0; i < 30; i++) {
          const r = await intento();
          assert.equal(r.status, 400, `intento ${i + 1}`);
        }
        const bloqueado = await intento();
        assert.equal(bloqueado.status, 429);
        assert.match(bloqueado.json.error, /Demasiados mensajes desde esta conexión/);
        assert.equal(bloqueado.headers["retry-after"], "600");
        assert.match(bloqueado.headers["retry-after"], /^\d+$/);

        avanzar(599000);
        const casi = await intento();
        assert.equal(casi.status, 429);
        assert.equal(casi.headers["retry-after"], "1");

        avanzar(1000);
        const reiniciado = await intento();
        assert.equal(reiniciado.status, 400);
        assert.equal(llamadas.length, 0);
      });
    }),
  );
});

test("los intentos fallidos por IP no consumen la cuota de envíos", async () => {
  const ip = "198.51.100.88";
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      for (let i = 0; i < 5; i++) {
        const r = await invocar({ headers: { "x-forwarded-for": ip }, rawBody: "{no es json" });
        assert.equal(r.status, 400);
      }
      for (let i = 0; i < 10; i++) {
        const r = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) });
        assert.equal(r.status, 200, `envío ${i + 1}`);
      }
      const bloqueado = await invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) });
      assert.equal(bloqueado.status, 429);
      assert.match(bloqueado.json.error, /Demasiados mensajes/i);
      assert.equal(llamadas.length, 10);
    }),
  );
});

test("las peticiones simultáneas no se saltan el límite", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(
      async () => {
        await new Promise((resolver) => setTimeout(resolver, 20));
        return respuestaResendOk();
      },
      async (llamadas) => {
        const correo = `simultaneo${++contadorCorreo}@example.com`;
        const resultados = await Promise.all(
          Array.from({ length: 5 }, () =>
            invocar({ headers: { "x-forwarded-for": ipUnica() }, body: datosValidos({ correo }) }),
          ),
        );
        const estados = resultados.map((r) => r.status).sort((a, b) => a - b);
        assert.deepEqual(estados, [200, 200, 200, 429, 429]);
        assert.equal(llamadas.length, 3);
      },
    ),
  );

  await conEntorno(ENV, () =>
    conFetchFalso(
      async () => {
        await new Promise((resolver) => setTimeout(resolver, 20));
        return respuestaResendOk();
      },
      async (llamadas) => {
        const ip = "198.51.100.99";
        const resultados = await Promise.all(
          Array.from({ length: 12 }, () =>
            invocar({ headers: { "x-forwarded-for": ip }, body: datosValidos({ correo: correoUnico() }) }),
          ),
        );
        const estados = resultados.map((r) => r.status).sort((a, b) => a - b);
        assert.deepEqual(estados, [200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 429, 429]);
        assert.equal(llamadas.length, 10);
      },
    ),
  );
});

test("las ofertas de empleo legítimas pasan con aviso y no se rechazan", () => {
  const ofertas = [
    {
      asunto: "Vacante urgente",
      mensaje:
        "Hola, buscamos incorporar de forma inmediata un analista de marketing. Contrato indefinido, 40.000 euros brutos. Llámame al 600 000 000.",
    },
    {
      asunto: "Oferta de empleo",
      mensaje:
        "Te adjunto el enlace a la oferta: https://www.linkedin.com/jobs/view/123456 Si encaja contigo, inscríbete.",
    },
  ];
  for (const oferta of ofertas) {
    const analisis = analizarMensaje(oferta);
    assert.equal(analisis.sinSentido, false, oferta.asunto);
    assert.equal(analisis.rechazar, false, `${oferta.asunto}: ${JSON.stringify(analisis)}`);
    assert.equal(analisis.avisar, true, `${oferta.asunto}: ${JSON.stringify(analisis)}`);
  }
});

test("las solicitudes RGPD/GDPR pasan con aviso y no se rechazan", () => {
  const analisis = analizarMensaje({
    asunto: "Protección de datos",
    mensaje: "Solicito la supresión de mis datos personales conforme al RGPD y quiero ejercer mi derecho de acceso.",
  });
  assert.equal(analisis.sinSentido, false, JSON.stringify(analisis));
  assert.equal(analisis.rechazar, false, JSON.stringify(analisis));
  assert.equal(analisis.avisar, true, JSON.stringify(analisis));
});

test("la excepción de empleo o RGPD nunca se aplica a inapropiado ni a sinsentido", () => {
  const inapropiado = analizarMensaje({
    asunto: "Vacante urgente",
    mensaje: "Eres un imbécil, cabrón, hijo de puta, tu web es una basura.",
  });
  assert.equal(inapropiado.clase, "inapropiado", JSON.stringify(inapropiado));
  assert.equal(inapropiado.rechazar, true);
  assert.equal(inapropiado.avisar, false);

  const sinsentido = analizarMensaje({
    asunto: "Vacante",
    mensaje: "aaaaaaaaaa vacante aaaaaaaaaa",
  });
  assert.equal(sinsentido.sinSentido, true);
  assert.equal(sinsentido.rechazar, true);
  assert.equal(sinsentido.avisar, false);
});

test("el spam y la publicidad sin vocabulario de empleo ni RGPD siguen rechazándose", () => {
  const casos = [
    ["Casino", "Juega en el mejor casino online y gana premios increíbles con bonos exclusivos para nuevos jugadores."],
    ["Criptomonedas", "Invierte en criptomonedas con rendimientos garantizados del 20% semanal, regístrate ya y multiplica tu dinero."],
    ["SEO", "Posicionamos tu web en Google con servicios SEO garantizados, pide tu presupuesto gratis sin compromiso."],
    ["Préstamos", "Solicita préstamos rápidos sin avales ni comisiones ocultas, dinero inmediato en tu cuenta."],
    ["Seguidores", "Compra seguidores reales para tus redes sociales al mejor precio, entrega inmediata y garantizada."],
  ];
  for (const [asunto, mensaje] of casos) {
    const analisis = analizarMensaje({ asunto, mensaje });
    assert.equal(analisis.sinSentido, false, asunto);
    assert.equal(analisis.rechazar, true, `${asunto}: ${JSON.stringify(analisis)}`);
    assert.equal(analisis.avisar, false, asunto);
  }
});

test("una oferta de empleo legítima se envía marcada como posible spam", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const body = datosValidos({
        asunto: "Vacante urgente",
        mensaje:
          "Hola, buscamos incorporar de forma inmediata un analista de marketing. Contrato indefinido, 40.000 euros brutos. Llámame al 600 000 000.",
      });
      const r = await invocar({ body });
      assert.equal(r.status, 200);
      const cuerpo = JSON.parse(llamadas[0].opciones.body);
      assert.equal(cuerpo.subject, "[Web][¿Spam?] Vacante urgente");
      assert.match(cuerpo.text, /^Aviso del filtro antispam: posible spam/);
      assert.equal(cuerpo.reply_to, body.correo);
    }),
  );
});

test("los errores de spam y publicidad terminan con el texto exacto", async () => {
  const final = "Si crees que es un error, cambia la redacción o escríbeme por LinkedIn.";
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const spam = await invocar({
        body: datosValidos({
          asunto: "Oferta",
          mensaje: "Gana dinero fácil desde casa con criptomonedas, visita nuestro sitio web y solicita tu bono.",
        }),
      });
      assert.equal(spam.status, 422);
      assert.ok(spam.json.error.endsWith(final), spam.json.error);

      const publicidad = await invocar({
        body: datosValidos({
          asunto: "Servicios",
          mensaje: "Hola, ofrezco servicios de marketing digital y posicionamiento SEO para tu web.",
        }),
      });
      assert.equal(publicidad.status, 422);
      assert.ok(publicidad.json.error.endsWith(final), publicidad.json.error);
      assert.equal(llamadas.length, 0);
    }),
  );
});

test("valida correos con dos puntos seguidos o punto al inicio o final de la parte local", async () => {
  await conEntorno(ENV, () =>
    conFetchFalso(respuestaResendOk, async (llamadas) => {
      const invalidos = ["ana..perez@example.com", "ana@example..com", ".ana@example.com", "ana.@example.com"];
      for (const correo of invalidos) {
        const r = await invocar({ body: datosValidos({ correo }) });
        assert.equal(r.status, 400, correo);
        assert.equal(r.json.campos.correo, "Escribe un correo electrónico válido.", correo);
      }
      const valido = await invocar({ body: datosValidos({ correo: `ana.perez${++contadorCorreo}@example.com` }) });
      assert.equal(valido.status, 200);
      assert.equal(llamadas.length, 1);
    }),
  );
});

test("los insultos directos se rechazan aunque el modelo dude, incluso si hablan de empleo", () => {
  for (const mensaje of [
    "vete a la mierda payaso",
    "gilipollas, no sabes nada de datos",
    "eres un inútil y un imbécil",
    "Oferta de empleo para ti, gilipollas",
  ]) {
    const analisis = analizarMensaje({ asunto: "hola", mensaje });
    assert.equal(analisis.clase, "inapropiado", mensaje);
    assert.equal(analisis.rechazar, true, mensaje);
  }
});

test("las palabrotas sueltas en mensajes amables o quejas no se rechazan", () => {
  for (const mensaje of [
    "Qué pasada de portfolio, joder, enhorabuena.",
    "Me parece una mierda cómo mide la atribución mi agencia actual y busco ayuda.",
  ]) {
    assert.equal(analizarMensaje({ asunto: "Consulta", mensaje }).rechazar, false, mensaje);
  }
});
