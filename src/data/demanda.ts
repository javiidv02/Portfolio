// Presupuesto que sigue a la demanda: temporadas ya simuladas para cada adelanto o retraso y cada intensidad.
// Los genera analisis/cola-presupuesto/experimentos.py malla. Clave: días de desfase | intensidad.
import datos from "./demanda.json";

type Plan = { b: number; p: number; g: number[] }; // beneficio, reservas y gasto diario (media de 7 días)
type Celda = { dif: [number, number]; l: number[]; h: Plan; d: Plan };
const { historico, celdas } = datos as unknown as { historico: number[]; celdas: Record<string, Celda> };
export interface Temporada { desfase: number; fuerza: string }
export const INICIAL: Temporada = { desfase: -10, fuerza: "1.0" };
const buscar = (t: Temporada) => celdas[`${t.desfase}|${t.fuerza}`];

// ---- Dibujo (coordenadas SVG) ----
export const W = 360, H = 240, M = { t: 14, r: 10, b: 44, l: 58 };
const DIAS = historico.length;
const techo = (v: number, paso: number) => Math.ceil(v / paso) * paso;
export const TOPE_L = techo(Math.max(...Object.values(celdas).flatMap((c) => c.l)), 2500);
export const TOPE_G = techo(Math.max(...Object.values(celdas).flatMap((c) => [...c.h.g, ...c.d.g])), 1500);
export const x = (d: number) => M.l + (d / (DIAS - 1)) * (W - M.l - M.r);
export const y = (v: number, tope: number) => H - M.b - (v / tope) * (H - M.t - M.b);
const linea = (s: number[], tope: number) => s.map((v, i) => `${x(i).toFixed(1)},${y(v, tope).toFixed(1)}`).join(" ");
export const lineaHistorico = linea(historico, TOPE_L);
export const lineas = (t: Temporada) => {
  const c = buscar(t);
  return { real: linea(c.l, TOPE_L), fijo: linea(c.h.g, TOPE_G), diario: linea(c.d.g, TOPE_G) };
};

// ---- Textos ----
export const miles = (v: number) => (v < 0 ? "−" : "") + String(Math.abs(Math.round(v))).replace(/\B(?=(\d{3})+$)/g, ".");
const cien = (v: number) => Math.round(v / 100) * 100;
export const cuando = (d: number) => (d === 0 ? "como otros años" : `${Math.abs(d)} días ${d < 0 ? "antes" : "después"}`);

export function resumen(t: Temporada) {
  const c = buscar(t), [m, ic] = c.dif;
  const dif = cien(c.d.b) - cien(c.h.b), res = Math.round(c.d.p) - Math.round(c.h.p);
  const mas = (v: number) => (v > 0 ? `+${miles(v)}` : miles(v));
  const pct = (v: number, base: number) => {
    const t = Math.abs((100 * v) / base).toFixed(1).replace(".", ",");
    return `${t === "0,0" ? "" : v > 0 ? "+" : "−"}${t}\u00a0%`;
  };
  const pb = pct(c.d.b - c.h.b, c.h.b), pp = pct(c.d.p - c.h.p, c.h.p);
  const claro = Math.abs(m) > ic;
  const frase = !claro
    ? "Aquí no hay una diferencia clara entre los dos planes."
    : m > 0
      ? `El plan que aprende gana unos ${miles(dif)} € más (${pb}) con el mismo presupuesto.`
      : `Aquí el reajuste semanal gana unos ${miles(-dif)} € más (${pct(c.h.b - c.d.b, c.d.b)}).`;
  return {
    frase,
    filas: [
      [`${miles(cien(c.h.b))}\u00a0€`, `${miles(cien(c.d.b))}\u00a0€`, `${mas(dif)}\u00a0€\n${pb}`],
      [miles(c.h.p), miles(c.d.p), `${mas(res)}\n${pp}`],
    ],
  };
}
