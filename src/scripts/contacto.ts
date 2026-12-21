// Lógica del diálogo de contacto: validación en cliente, envío a /api/contacto
// y estados accesibles. Los listeners se registran una sola vez en `document`,
// por lo que siguen funcionando después de las navegaciones SPA de Astro (ClientRouter).

const CAMPOS = ["nombre", "correo", "asunto", "mensaje"] as const;
type Campo = (typeof CAMPOS)[number];
type ControlCampo = HTMLInputElement | HTMLTextAreaElement;
type TipoEstado = "ok" | "error";

interface DatosContacto {
  nombre: string;
  correo: string;
  asunto: string;
  mensaje: string;
}

interface RespuestaContacto {
  ok?: boolean;
  error?: string;
  campos?: Partial<Record<Campo, string>>;
}

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX = { nombre: 80, correo: 254, asunto: 120, mensaje: 3000 } as const;
const LIMITE_TIEMPO_MS = 15000;
const TEXTO_BOTON = "Enviar mensaje";

// Disparador que abrió el diálogo, para devolverle el foco al cerrarse.
let disparador: HTMLElement | null = null;
let enviando = false;

function esCampo(valor: string | null): valor is Campo {
  return valor === "nombre" || valor === "correo" || valor === "asunto" || valor === "mensaje";
}

function controlDe(formulario: HTMLFormElement, campo: Campo): ControlCampo | null {
  return formulario.querySelector<ControlCampo>(`[name="${campo}"]`);
}

function errorDe(formulario: HTMLFormElement, campo: Campo): HTMLElement | null {
  return formulario.querySelector<HTMLElement>(`[data-error-para="${campo}"]`);
}

function estadoEn(contenedor: ParentNode | null): HTMLElement | null {
  return contenedor?.querySelector<HTMLElement>("[data-contacto-estado]") ?? null;
}

function anunciar(estado: HTMLElement | null, texto: string, tipo: TipoEstado): void {
  if (!estado) return;
  estado.dataset.tipo = tipo;
  estado.textContent = texto;
}

function limpiarEstado(estado: HTMLElement | null): void {
  if (!estado) return;
  estado.textContent = "";
  delete estado.dataset.tipo;
}

function mensajeError(campo: Campo, valor: string): string {
  switch (campo) {
    case "nombre":
      if (valor.length === 0) return "Escribe tu nombre.";
      if (valor.length < 2) return "El nombre debe tener al menos 2 caracteres.";
      if (valor.length > MAX.nombre) return "El nombre no puede superar los 80 caracteres.";
      return "";
    case "correo":
      if (valor.length === 0) return "Escribe tu correo electrónico.";
      return valor.length <= MAX.correo && RE_CORREO.test(valor) ? "" : "Escribe un correo electrónico válido.";
    case "asunto":
      if (valor.length === 0) return "Escribe un asunto.";
      return valor.length > MAX.asunto ? "El asunto no puede superar los 120 caracteres." : "";
    case "mensaje":
      if (valor.length === 0) return "Escribe un mensaje.";
      if (valor.length < 10) return "El mensaje debe tener al menos 10 caracteres.";
      if (valor.length > MAX.mensaje) return "El mensaje no puede superar los 3000 caracteres.";
      return "";
    default:
      return "";
  }
}

function mostrarError(formulario: HTMLFormElement, campo: Campo, mensaje: string): void {
  const control = controlDe(formulario, campo);
  const error = errorDe(formulario, campo);
  if (error) {
    error.textContent = mensaje;
    error.hidden = false;
  }
  control?.setAttribute("aria-invalid", "true");
}

function limpiarError(formulario: HTMLFormElement, campo: Campo): void {
  const control = controlDe(formulario, campo);
  const error = errorDe(formulario, campo);
  if (error) {
    error.hidden = true;
    error.textContent = "";
  }
  control?.removeAttribute("aria-invalid");
}

function validarFormulario(formulario: HTMLFormElement): DatosContacto | null {
  const datos: DatosContacto = { nombre: "", correo: "", asunto: "", mensaje: "" };
  let primeroInvalido: ControlCampo | null = null;

  for (const campo of CAMPOS) {
    const control = controlDe(formulario, campo);
    const valor = control ? control.value.trim() : "";
    datos[campo] = valor;

    const error = mensajeError(campo, valor);
    if (error) {
      mostrarError(formulario, campo, error);
      if (!primeroInvalido && control) primeroInvalido = control;
    } else {
      limpiarError(formulario, campo);
    }
  }

  if (primeroInvalido) {
    primeroInvalido.focus();
    return null;
  }
  return datos;
}

function enfocarNombre(dialogo: HTMLDialogElement): void {
  dialogo.querySelector<HTMLInputElement>("#contacto-nombre")?.focus();
}

function devolverFocoAlDisparador(): void {
  const volver = disparador;
  disparador = null;
  if (volver?.isConnected) volver.focus();
}

function cerrarDialogo(dialogo: HTMLDialogElement): void {
  if (!dialogo.open) return;
  dialogo.close();
  // El evento `close` se despacha de forma asíncrona; adelantamos el foco para no depender de ese turno.
  devolverFocoAlDisparador();
}

function clicFueraDelDialogo(dialogo: HTMLDialogElement, evento: MouseEvent): boolean {
  const caja = dialogo.getBoundingClientRect();
  // Sin layout (algunos entornos de prueba) no hay caja que comparar.
  if (caja.width === 0 && caja.height === 0) return true;
  return (
    evento.clientX < caja.left ||
    evento.clientX > caja.right ||
    evento.clientY < caja.top ||
    evento.clientY > caja.bottom
  );
}

async function enviarFormulario(
  formulario: HTMLFormElement,
  dialogo: HTMLDialogElement | null,
  estado: HTMLElement | null,
  datos: DatosContacto,
): Promise<void> {
  if (enviando) return;
  enviando = true;

  const boton = formulario.querySelector<HTMLButtonElement>("[data-contacto-enviar]");
  const inicio = Number(formulario.dataset.inicio || 0);
  const cuerpo = JSON.stringify({
    ...datos,
    website: formulario.querySelector<HTMLInputElement>('[name="website"]')?.value ?? "",
    _espera: Math.max(0, Date.now() - inicio),
  });

  if (boton) {
    boton.disabled = true;
    boton.setAttribute("aria-busy", "true");
    boton.textContent = "Enviando…";
  }
  formulario.setAttribute("aria-busy", "true");

  const control = new AbortController();
  const temporizador = window.setTimeout(() => control.abort(), LIMITE_TIEMPO_MS);

  try {
    const respuesta = await fetch("/api/contacto", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: cuerpo,
      credentials: "same-origin",
      signal: control.signal,
    });

    let resultado: RespuestaContacto | null = null;
    try {
      resultado = (await respuesta.json()) as RespuestaContacto;
    } catch {
      resultado = null;
    }

    if (respuesta.ok && resultado?.ok) {
      formulario.reset();
      formulario.dataset.inicio = String(Date.now());
      anunciar(estado, "Mensaje enviado. Te responderé lo antes posible.", "ok");
      return;
    }

    if (resultado?.campos) {
      let primero: ControlCampo | null = null;
      for (const campo of CAMPOS) {
        const mensaje = resultado.campos[campo];
        if (typeof mensaje === "string" && mensaje) {
          mostrarError(formulario, campo, mensaje);
          if (!primero) primero = controlDe(formulario, campo);
        }
      }
      primero?.focus();
    }

    anunciar(
      estado,
      typeof resultado?.error === "string" && resultado.error
        ? resultado.error
        : "No se pudo enviar el mensaje. Inténtalo de nuevo dentro de unos minutos.",
      "error",
    );
  } catch {
    anunciar(
      estado,
      "No se pudo enviar el mensaje. Comprueba tu conexión e inténtalo de nuevo.",
      "error",
    );
  } finally {
    window.clearTimeout(temporizador);
    enviando = false;
    formulario.removeAttribute("aria-busy");
    if (boton) {
      boton.disabled = false;
      boton.removeAttribute("aria-busy");
      boton.textContent = TEXTO_BOTON;
    }
  }
}

function manejarEnvio(evento: Event): void {
  const formulario = evento.target;
  if (!(formulario instanceof HTMLFormElement) || !formulario.matches("[data-contacto-form]")) return;
  // Se corta el evento antes de que ClientRouter (Astro) lo intercepte y navegue con los campos.
  evento.preventDefault();
  evento.stopPropagation();
  if (typeof evento.stopImmediatePropagation === "function") evento.stopImmediatePropagation();

  const dialogo = formulario.closest<HTMLDialogElement>("[data-contacto-dialog]");
  const estado = estadoEn(dialogo ?? formulario);
  if (enviando) return;
  limpiarEstado(estado);

  if (!formulario.dataset.inicio) formulario.dataset.inicio = String(Date.now());
  const datos = validarFormulario(formulario);
  if (!datos) return;

  void enviarFormulario(formulario, dialogo, estado, datos);
}

function manejarEntrada(evento: Event): void {
  const objetivo = evento.target;
  if (!(objetivo instanceof HTMLElement)) return;
  const formulario = objetivo.closest<HTMLFormElement>("[data-contacto-form]");
  if (!formulario) return;
  const campo = objetivo.getAttribute("name");
  if (!esCampo(campo)) return;
  limpiarError(formulario, campo);
}

function manejarClick(evento: MouseEvent): void {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;

  const botonCerrar = objetivo.closest<HTMLElement>("[data-contacto-cerrar]");
  if (botonCerrar) {
    const dialogo = botonCerrar.closest<HTMLDialogElement>("[data-contacto-dialog]");
    if (dialogo) cerrarDialogo(dialogo);
    return;
  }

  if (objetivo instanceof HTMLDialogElement && objetivo.matches("[data-contacto-dialog]")) {
    // El relleno interior del diálogo también tiene como target el propio diálogo;
    // solo cerramos cuando el clic cae fuera de su caja (fondo exterior).
    if (objetivo.open && clicFueraDelDialogo(objetivo, evento)) cerrarDialogo(objetivo);
    return;
  }

  const nuevoDisparador = objetivo.closest<HTMLElement>("[data-contacto]");
  if (nuevoDisparador) {
    evento.preventDefault();
    const dialogo = document.querySelector<HTMLDialogElement>("[data-contacto-dialog]");
    if (!dialogo) return;

    if (!dialogo.open) {
      disparador = nuevoDisparador;
      const formulario = dialogo.querySelector<HTMLFormElement>("[data-contacto-form]");
      if (formulario) formulario.dataset.inicio = String(Date.now());
      limpiarEstado(estadoEn(dialogo));
      try {
        dialogo.showModal();
      } catch {
        disparador = null;
        return;
      }
    }
    enfocarNombre(dialogo);
  }
}

function manejarCierre(evento: Event): void {
  const objetivo = evento.target;
  if (!(objetivo instanceof HTMLDialogElement) || !objetivo.matches("[data-contacto-dialog]")) return;
  // Cubre cierres ajenos a los botones, como Escape o un close() nativo.
  devolverFocoAlDisparador();
}

export function initContacto(): void {
  if ((window as any).__contactoInit) return;
  (window as any).__contactoInit = true;

  document.addEventListener("click", manejarClick);
  document.addEventListener("submit", manejarEnvio, true);
  document.addEventListener("input", manejarEntrada);
  // El evento `close` no burbujea: se escucha en fase de captura.
  document.addEventListener("close", manejarCierre, true);
}
