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
