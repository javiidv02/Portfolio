// Lógica del diálogo de contacto. Los listeners se registran una sola vez en `document`,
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

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Disparador que abrió el diálogo, para devolverle el foco al cerrarse.
let disparador: HTMLElement | null = null;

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
      return valor.length < 2 ? "El nombre debe tener al menos 2 caracteres." : "";
    case "correo":
      if (valor.length === 0) return "Escribe tu correo electrónico.";
      return RE_CORREO.test(valor) ? "" : "Escribe un correo electrónico válido.";
    case "asunto":
      return valor.length === 0 ? "Escribe un asunto." : "";
    case "mensaje":
      if (valor.length === 0) return "Escribe un mensaje.";
      return valor.length < 10 ? "El mensaje debe tener al menos 10 caracteres." : "";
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

function construirMailto(email: string, datos: DatosContacto): string {
  const cuerpo = `${datos.mensaje}\n\n— ${datos.nombre}\n${datos.correo}`;
  return `mailto:${email}?subject=${encodeURIComponent(datos.asunto)}&body=${encodeURIComponent(cuerpo)}`;
}

function construirTextoMensaje(email: string, datos: DatosContacto): string {
  return `Para: ${email}\nAsunto: ${datos.asunto}\n\n${datos.mensaje}\n\n${datos.nombre} (${datos.correo})`;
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

function copiarConTextarea(texto: string, contenedor: HTMLElement): boolean {
  const area = document.createElement("textarea");
  const focoPrevio = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  try {
    area.value = texto;
    area.setAttribute("readonly", "");
    area.setAttribute("aria-hidden", "true");
    area.style.cssText = "position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";
    // Se añade dentro del diálogo para que el respaldo funcione con el diálogo modal abierto.
    contenedor.appendChild(area);
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, area.value.length);
    return typeof document.execCommand === "function" && document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    if (focoPrevio?.isConnected) focoPrevio.focus({ preventScroll: true });
  }
}

async function copiarTexto(texto: string, contenedor: HTMLElement): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Sin permiso o sin contexto seguro: se intenta el respaldo con textarea.
    }
  }
  return copiarConTextarea(texto, contenedor);
}

async function copiarCorreoElectronico(boton: Element): Promise<void> {
  const dialogo = boton.closest<HTMLDialogElement>("[data-contacto-dialog]");
  if (!dialogo) return;
  const estado = estadoEn(dialogo);
  const email = (dialogo.dataset.email ?? "").trim();

  if (!email) {
    anunciar(estado, "No hay un correo de contacto disponible para copiar.", "error");
    return;
  }

  const copiado = await copiarTexto(email, dialogo);
  if (copiado) {
    anunciar(estado, "Correo copiado al portapapeles.", "ok");
  } else {
    anunciar(estado, "No se pudo copiar el correo. Selecciona la dirección y cópiala manualmente.", "error");
  }
}

async function copiarMensajeContacto(boton: Element): Promise<void> {
  const dialogo = boton.closest<HTMLDialogElement>("[data-contacto-dialog]");
  if (!dialogo) return;
  const formulario = dialogo.querySelector<HTMLFormElement>("[data-contacto-form]");
  if (!formulario) return;
  const estado = estadoEn(dialogo);
  limpiarEstado(estado);

  const datos = validarFormulario(formulario);
  if (!datos) return;

  const email = (dialogo.dataset.email ?? "").trim();
  if (!email) {
    anunciar(estado, "No hay un correo de contacto disponible. No se pudo preparar el mensaje.", "error");
    return;
  }

  const copiado = await copiarTexto(construirTextoMensaje(email, datos), dialogo);
  if (copiado) {
    anunciar(estado, `Mensaje copiado al portapapeles. Pégalo en tu aplicación de correo y envíalo a ${email}.`, "ok");
  } else {
    anunciar(estado, "No se pudo copiar el mensaje. Inténtalo de nuevo o cópialo manualmente.", "error");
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
  limpiarEstado(estado);

  const datos = validarFormulario(formulario);
  if (!datos) return;

  const email = (dialogo?.dataset.email ?? "").trim();
  if (!dialogo || !email) {
    anunciar(estado, "No hay un correo de contacto disponible. Copia el mensaje y envíalo manualmente.", "error");
    return;
  }

  anunciar(estado, "Correo preparado para abrir en tu aplicación de correo o copiar manualmente.", "ok");
  window.location.href = construirMailto(email, datos);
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

async function manejarClick(evento: MouseEvent): Promise<void> {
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
      try {
        dialogo.showModal();
      } catch {
        disparador = null;
        return;
      }
    }
    enfocarNombre(dialogo);
    return;
  }

  const botonCopiarCorreo = objetivo.closest<HTMLElement>("[data-contacto-copiar-correo]");
  if (botonCopiarCorreo) {
    await copiarCorreoElectronico(botonCopiarCorreo);
    return;
  }

  const botonCopiarMensaje = objetivo.closest<HTMLElement>("[data-contacto-copiar-mensaje]");
  if (botonCopiarMensaje) {
    await copiarMensajeContacto(botonCopiarMensaje);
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

  document.addEventListener("click", (evento) => {
    void manejarClick(evento);
  });
  document.addEventListener("submit", manejarEnvio, true);
  document.addEventListener("input", manejarEntrada);
  // El evento `close` no burbujea: se escucha en fase de captura.
  document.addEventListener("close", manejarCierre, true);
}
