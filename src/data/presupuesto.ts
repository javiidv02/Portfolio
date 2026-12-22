// Caso de presupuesto de medios: mismas curvas y mismo método que el código de MATLAB publicado en
// https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/presupuesto-medios
// Lo usan la página al compilar y el control deslizante en el navegador. Cifras en miles de euros.
const TOTAL = 1787.6905180805948; // último año de los datos simulados de Robyn
const GASTO_MARCA = 1.8e9 / 141; // libras al año por marca (Profit Ability 2)
const BANDA = 0.3;
const estudio = [
  { n: "Televisión", roi: 1.82, cuota: 0.35, sat: 330000 },
  { n: "Exterior", roi: 1.19, cuota: 0.05, sat: 56000 },
  { n: "Prensa", roi: 2.74, cuota: 0.033, sat: 123000 },
  { n: "Buscadores", roi: 2.29, cuota: 0.189, sat: 47000 },
  { n: "Redes sociales", roi: 1.62, cuota: 0.132, sat: 31000 },
];
const suma = (v: number[]) => v.reduce((a, b) => a + b, 0);
const cuotas = suma(estudio.map((c) => c.cuota));

export const canales = estudio.map((c) => {
  const partida = (TOTAL * c.cuota) / cuotas;
  const uso = (GASTO_MARCA * c.cuota) / 52 / c.sat;
  return { n: c.n, partida, S: partida / uso, k: (c.roi * partida) / Math.log(1 + uso), min: (1 - BANDA) * partida, max: (1 + BANDA) * partida };
});
export const curva = (i: number, x: number) => canales[i].k * Math.log(1 + x / canales[i].S);

// Reparto con más beneficio: todos los canales libres rinden lo mismo en su último euro (lambda)
export function mejorReparto(recorte: number) {
  const total = TOTAL * (1 - recorte);
  const reparto = (l: number) => canales.map((c) => Math.min(c.max, Math.max(c.min, c.k / l - c.S)));
  let bajo = 0.5, alto = 5;
  for (let j = 0; j < 80; j++) {
    const l = (bajo + alto) / 2;
    if (suma(reparto(l)) > total) bajo = l; else alto = l;
  }
  const lambda = (bajo + alto) / 2;
  const x = reparto(lambda);
  return { total, lambda, x, beneficio: suma(x.map((v, i) => curva(i, v))) };
}

// ---- Dibujo (coordenadas SVG) ----
export const W = 400, H = 350, M = { t: 14, r: 12, b: 50, l: 74 };
const escala = (x0: number, x1: number, y0: number, y1: number) => ({
  x: (v: number) => M.l + ((v - x0) / (x1 - x0)) * (W - M.l - M.r),
  y: (v: number) => H - M.b - ((v - y0) / (y1 - y0)) * (H - M.t - M.b),
});
export const g1 = escala(0, 1150, 0, 2000);
export const g2 = escala(540, 1120, 280, 620);
const puntos = (e: typeof g1, v: number[][]) => v.map(([a, b]) => `${e.x(a).toFixed(1)},${e.y(b).toFixed(1)}`).join(" ");
const tramo = (a: number, b: number) => Array.from({ length: 41 }, (_, j) => a + ((b - a) * j) / 40);

export const trazos = canales.map((c, i) => ({
  entera: puntos(g1, tramo(0, Math.min(1140, 1.5 * c.partida)).map((x) => [x, curva(i, x)])),
  valida: puntos(g1, tramo(c.min, c.max).map((x) => [x, curva(i, x)])),
  zona: puntos(g1, [[c.min, 0], ...tramo(c.min, c.max).map((x) => [x, curva(i, x)]), [c.max, 0]]),
}));

const [TV, , , BUS] = canales;
export function escena(recorte: number) {
  const r = mejorReparto(recorte);
  const libre = r.total - r.x[1] - r.x[2] - r.x[4]; // lo que queda para televisión y buscadores
  // Rectángulo de la banda cortado por la diagonal del presupuesto
  const esquinas = [[TV.min, BUS.min], [TV.max, BUS.min], [TV.max, BUS.max], [TV.min, BUS.max]];
  const dentro = ([a, b]: number[]) => a + b <= libre + 1e-9;
  const zona: number[][] = [];
  esquinas.forEach((p, j) => {
    const q = esquinas[(j + 1) % 4];
    if (dentro(p)) zona.push(p);
    if (dentro(p) !== dentro(q)) {
      const t = (libre - p[0] - p[1]) / (q[0] + q[1] - p[0] - p[1]);
      zona.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  });
  const C = curva(0, r.x[0]) + curva(3, r.x[3]);
  const iso = tramo(540, 1120)
    .map((x) => [x, BUS.S * (Math.exp((C - curva(0, x)) / BUS.k) - 1)])
    .filter(([, y]) => y >= 280 && y <= 620);
  return {
    ...r,
    zona: puntos(g2, zona),
    iso: puntos(g2, iso),
    p1: r.x.map((x, i) => [g1.x(x), g1.y(curva(i, x))]),
    p2: [g2.x(r.x[0]), g2.y(r.x[3])],
  };
}

// ---- Textos del control ----
const base = mejorReparto(0);
export const miles = (v: number) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ".");
const cambio = (v: number) => (Math.round(v) === 0 ? "0" : (v > 0 ? "+" : "−") + miles(Math.abs(v)));
const dec = (v: number, d: number) => v.toFixed(d).replace(".", ",");
export function resumen(recorte: number) {
  const r = mejorReparto(recorte);
  const topaTV = r.x[0] <= TV.min + 1e-6;
  const porque =
    recorte === 0
      ? "Este es el mejor reparto con todo el presupuesto. Televisión y buscadores rinden lo mismo en su último euro."
      : topaTV
        ? "La televisión ya está en su mínimo, así que el resto del recorte sale de buscadores y cada euro duele más."
        : "De cada euro recortado, 81 céntimos salen de televisión y 19 de buscadores. Los demás canales no se mueven.";
  return {
    recorte: `${Math.round(recorte * 100)}\u00a0%`,
    filas: r.x.map((x, i) => ({ x: miles(x), d: cambio(x - base.x[i]) })),
    total: { x: miles(r.total), d: cambio(r.total - base.total) },
    beneficio: { x: miles(r.beneficio), d: cambio(r.beneficio - base.beneficio) },
    pct: recorte === 0 ? "0\u00a0%" : `−${dec(100 * (1 - r.beneficio / base.beneficio), 1)}\u00a0%`,
    lambda: `${dec(r.lambda, 2)} €`,
    porque,
  };
}
