export const formatoFecha = (d: Date) =>
  d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");

export const formatoMes = (d: Date) =>
  d.toLocaleDateString("es-ES", { month: "short", year: "numeric" }).replace(".", "");

export const publicados = <T extends { data: { borrador: boolean; fecha: Date } }>(items: T[]) =>
  items.filter((i) => !i.data.borrador).sort((a, b) => b.data.fecha.getTime() - a.data.fecha.getTime());

export const minutosLectura = (texto = "") => Math.max(1, Math.round(texto.split(/\s+/).length / 200));
