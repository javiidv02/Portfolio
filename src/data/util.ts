export const formatoFecha = (d: Date) =>
  d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

export const publicados = <T extends { data: { borrador: boolean; fecha: Date } }>(items: T[]) =>
  items.filter((i) => !i.data.borrador).sort((a, b) => b.data.fecha.getTime() - a.data.fecha.getTime());
