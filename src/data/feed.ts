import { getCollection } from "astro:content";
import { actualizaciones } from "./perfil";
import { publicados } from "./util";

export type Tipo = "post" | "proyecto" | "perfil" | "trayectoria";
export type ItemFeed = { fecha: Date; tipo: Tipo; titulo: string; texto: string; href?: string };

export async function obtenerFeed(): Promise<ItemFeed[]> {
  const posts = publicados(await getCollection("posts"));
  const proyectos = publicados(await getCollection("proyectos"));
  return [
    ...posts.map((p) => ({ fecha: p.data.fecha, tipo: "post" as const, titulo: p.data.titulo, texto: p.data.resumen, href: `/posts/${p.id}` })),
    ...proyectos.map((p) => ({ fecha: p.data.fecha, tipo: "proyecto" as const, titulo: p.data.titulo, texto: p.data.resumen, href: `/portfolio/${p.id}` })),
    ...actualizaciones.map((a) => ({ ...a, fecha: new Date(a.fecha) })),
  ].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
}
