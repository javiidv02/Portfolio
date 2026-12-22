// La fábrica del TFG cuando cambian los pedidos (D) y el coste de P1:
// min c·x1 + 4·x2  s.a. 2x1 + x2 <= 100, x1 <= 40, x2 <= 60, x1 + x2 >= D, x >= 0.
// Lo usan la página al compilar y los dos controles en el navegador.
// El coste de P1 se maneja en céntimos enteros para que el empate (400) sea exacto.
export const HOY = [0, 30];

export function planes(D: number, cent: number) {
  const m = (D - 30) / 2;
  const arreglo = [m, 30 + m]; // plan válido más cercano al de hoy
  const empate = cent === 400;
  // Con empate son óptimos todos los puntos del borde x1 + x2 = D entre estos dos extremos
  const extremos = [[0, D], [Math.min(D, 40), Math.max(0, D - 40)]];
  const mejor = empate ? null : extremos[cent > 400 ? 0 : 1];
  const coste = ([a, b]: number[]) => Math.round(cent * a + 400 * b); // en céntimos
  const distancia = ([a, b]: number[]) => Math.hypot(a - HOY[0], b - HOY[1]);
  return {
    arreglo, mejor, empate, extremos,
    coste: { hoy: coste(HOY), arreglo: coste(arreglo), mejor: coste(mejor ?? extremos[0]) },
    distancia: { arreglo: distancia(arreglo), mejor: mejor && distancia(mejor) },
  };
}

// ---- Dibujo (coordenadas SVG). Una unidad mide lo mismo en los dos ejes: las distancias se ven tal como son ----
export const U = 5, M = { t: 14, r: 30, b: 50, l: 50 };
export const W = M.l + 45 * U + M.r, H = M.t + 66 * U + M.b;
export const px = (v: number) => M.l + v * U;
export const py = (v: number) => H - M.b - v * U;
const pts = (a: number[][]) => a.map(([p, q]) => `${px(p)},${py(q)}`).join(" ");

// Flecha desde el plan de hoy, recortada para no tapar los puntos; vacía si están demasiado juntos
function flecha(destino: number[], margen: number) {
  const x0 = px(HOY[0]), y0 = py(HOY[1]), x1 = px(destino[0]), y1 = py(destino[1]);
  const largo = Math.hypot(x1 - x0, y1 - y0);
  if (largo < margen + 16) return "";
  const en = (l: number) => `${(x0 + ((x1 - x0) * l) / largo).toFixed(1)} ${(y0 + ((y1 - y0) * l) / largo).toFixed(1)}`;
  return `M${en(8)} L${en(largo - margen)}`;
}

// ---- Textos ----
const num = (v: number) => String(Math.round(v * 100) / 100).replace(".", ",");
export const euros = (cent: number) => `${(cent / 100).toFixed(cent % 100 ? 2 : 0).replace(".", ",")}\u00a0€`;
const dist = (v: number) => v.toFixed(2).replace(".", ",");

function frase(D: number, cent: number) {
  const p = planes(D, cent);
  if (p.empate)
    return D === 30
      ? `P1 y P2 cuestan lo mismo, así que da igual: cualquier reparto de los 30 pedidos cuesta ${euros(p.coste.mejor)} al día, también el plan de hoy.`
      : `P1 y P2 cuestan lo mismo, así que da igual cómo repartir los ${D} pedidos: cualquier reparto marcado en naranja cuesta ${euros(p.coste.mejor)} al día.`;
  if (cent > 400)
    return D === 30
      ? `Nada cambia: con 30 pedidos, el plan de hoy sigue siendo el mejor. Se hace solo P2, por ${euros(p.coste.hoy)} al día.`
      : `Con ${D} pedidos, el plan de hoy no llega. Tocarlo lo menos posible cuesta ${euros(p.coste.arreglo)} al día y el mejor plan, ${euros(p.coste.mejor)}: el arreglo pequeño sale ${euros(p.coste.arreglo - p.coste.mejor)} más caro.`;
  const [a, b] = p.mejor!;
  const reparto = b === 0 ? `hacer solo P1 (${a} unidades)` : `hacer ${a} unidades de P1, que es su máximo, y ${b} de P2`;
  return D === 30
    ? `Conviene pasarse a P1: ${reparto} ahorra ${euros(p.coste.hoy - p.coste.mejor)} al día frente al plan de hoy.`
    : `Conviene pasarse a P1: ${reparto} ahorra ${euros(p.coste.arreglo - p.coste.mejor)} al día frente a tocar el plan de hoy lo menos posible.`;
}

export function escena(D: number, cent: number) {
  const p = planes(D, cent);
  const [e0, e1] = p.extremos;
  const junto = (a: number[] | null, b: number[]) => !!a && a[0] === b[0] && a[1] === b[1];
  return {
    ...p,
    zona: pts([[0, D], [0, 60], [20, 60], [40, 20], ...(D <= 40 ? [[40, 0], [D, 0]] : [[40, D - 40]])]),
    pedidos: pts([[0, D], [D, 0]]),
    segmento: p.empate ? pts(p.extremos) : "",
    pArreglo: [px(p.arreglo[0]), py(p.arreglo[1])],
    pMejor: p.mejor ? [px(p.mejor[0]), py(p.mejor[1])] : null,
    fArreglo: flecha(p.arreglo, 9),
    fMejor: p.mejor ? flecha(p.mejor, 12) : "",
    nota: !junto(p.arreglo, HOY) ? "" : junto(p.mejor, HOY) ? "los tres coinciden" : "hoy y arreglo coinciden",
    txt: {
      pedidos: `${D}`,
      coste: euros(cent),
      llega: D > 30 ? "no llega" : "",
      hoy: ["0", "30", euros(p.coste.hoy), "0,00"],
      arreglo: [num(p.arreglo[0]), num(p.arreglo[1]), euros(p.coste.arreglo), dist(p.distancia.arreglo)],
      mejor: p.mejor
        ? [num(p.mejor[0]), num(p.mejor[1]), euros(p.coste.mejor), dist(p.distancia.mejor!)]
        : ["Cualquier reparto", "", euros(p.coste.mejor), ""],
      frase: frase(D, cent),
      grafico: `Planes de producción con ${D} pedidos. Plan de hoy: 0 unidades de P1 y 30 de P2. Arreglo mínimo: ${num(p.arreglo[0])} de P1 y ${num(p.arreglo[1])} de P2. ` +
        (p.mejor ? `Mejor plan: ${num(p.mejor[0])} de P1 y ${num(p.mejor[1])} de P2.` : `Mejor plan: cualquier reparto entre ${num(e0[0])} y ${num(e1[0])} unidades de P1 que sume ${D}.`),
    },
  };
}
