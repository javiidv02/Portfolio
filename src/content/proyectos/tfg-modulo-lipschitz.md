---
titulo: "TFG: ¿Cuánto hay que reajustar un plan si cambian los datos?"
resumen: "Medir cuánto hay que corregir un plan de producción para que siga siendo viable cuando sus límites cambian un poco."
fecha: 2025-07-01
etiquetas: ["Optimización", "Programación lineal", "MATLAB"]
tipo: "TFG"
contexto: "Trabajo de Fin de Grado · Universidad Miguel Hernández de Elche · 2025"
documento: "https://dspace.umh.es/server/api/core/bitstreams/7e7241f1-c61c-4d48-8f1c-339094b4c777/content"
documentoTexto: "Leer el TFG (PDF)"
ficha:
  - { k: "Área", v: "Optimización y análisis variacional" }
  - { k: "Modelo", v: "Programación lineal $\\pi(c, b)$ con perturbaciones del lado derecho $b$" }
  - { k: "Medida", v: "Módulo de Lipschitz del conjunto factible (propiedad de Aubin)" }
  - { k: "Método", v: "Restricciones activas + distancia mínima a una envoltura convexa (problema cuadrático)" }
  - { k: "Herramientas", v: "MATLAB: linprog, quadprog" }
  - { k: "Resultado", v: "$\\bar x = (0, 30)$, coste 120 €, $\\operatorname{lip} \\approx 0{,}7071$" }
visual: "tfg"
borrador: false
---

## La idea

Muchas empresas deciden cuánto producir, comprar o invertir resolviendo problemas de **programación lineal**: buscan la mejor opción posible (la más barata o la más rentable) respetando unas condiciones, como la materia prima disponible, la capacidad de las máquinas o los pedidos mínimos.

Pero esas condiciones casi nunca son exactas. ¿Qué pasa si mañana llega un poco menos de material o cambia un contrato? Mi TFG, dirigido por la profesora M. J. Cánovas en la Universidad Miguel Hernández, trata justo de eso: **medir cuánto hay que mover un plan para que siga cumpliendo las condiciones cuando los datos cambian ligeramente**. Esa medida se llama *módulo de Lipschitz*.

## Qué hice

- Repasé la teoría que hay detrás: qué es el conjunto de soluciones posibles y cómo se comporta ante pequeñas perturbaciones (la llamada propiedad de Aubin).
- Implementé en **MATLAB** una fórmula que permite calcular ese módulo paso a paso, a partir de la solución del problema y de un problema auxiliar de distancias.
- Lo apliqué a un caso empresarial: una fábrica con dos productos que debe minimizar costes cumpliendo límites de material, de capacidad y de demanda mínima.

## Detalle técnico

> El número que se calcula mide cuánto hay que reajustar un plan cuando cambian sus límites. Cuanto más pequeño, menos hay que tocar y más estable es el problema.

- **Marco.** Problema lineal $\pi(c, b)$: minimizar $c^\top x$ sujeto a $Ax \le b$. Se estudia cómo cambia el conjunto factible $F(b)$ cuando se perturba el lado derecho $b$. En el caso aplicado, como en el TFG, solo se perturban las restricciones de material y de demanda; las cotas $0 \le x_1 \le 40$ y $0 \le x_2 \le 60$ se mantienen fijas. La medida es el módulo de Lipschitz de $F$ en $(\bar b, \bar x)$, asociado a la propiedad de Aubin:

  $$
  d\big(x_2, F(b_1)\big) \le K \,\lVert b_2 - b_1 \rVert_\infty
  $$

  para $b_1, b_2$ cerca de $\bar b$ y $x_2 \in F(b_2)$ cerca de $\bar x$. El módulo de Lipschitz es la menor $K$ que cumple la desigualdad.

- **Cálculo.** Por el teorema de Cánovas, Dontchev, López y Parra, el módulo es el inverso de la distancia del origen a la envoltura convexa de los gradientes de las restricciones activas en $\bar x$:

  $$
  \begin{aligned}
  \operatorname{lip} F(\bar b, \bar x) &= \frac{1}{d\big(0,\, C_b(\bar x)\big)} \\[4pt]
  C_b(\bar x) &= \operatorname{conv}\{a_i : i \in I_b(\bar x)\}
  \end{aligned}
  $$

  La distancia es euclídea y sale de un problema cuadrático: minimizar $\lVert z \rVert^2$ sujeto a $z = \sum_i \lambda_i a_i$, con $\sum_i \lambda_i = 1$ y $\lambda_i \ge 0$.
- **Implementación en MATLAB.** `linprog` resuelve el primal y devuelve las restricciones activas y sus multiplicadores. `quadprog` calcula la distancia mínima, y el módulo sale como $1/\lVert z^\ast \rVert$.
- **Caso aplicado.** $\bar x = (0, 30)$ con coste 120 €. Entre las restricciones perturbadas, la única activa es $-x_1 - x_2 \le -30$, con multiplicador $\lambda = 4$ (la cota $x_1 \ge 0$ también se cumple con igualdad, pero es fija). La distancia es $\lVert(-1, -1)\rVert = \sqrt{2} \approx 1{,}4142$, así que $\operatorname{lip} F(\bar b, \bar x) \approx 0{,}7071$.

## Qué descubrí

En el ejemplo, lo óptimo era fabricar 30 unidades de P2 y ninguna de P1, con un coste de 120 €. El módulo de Lipschitz salió 0,71, menor que 1: cerca de esa solución, los planes posibles se mueven menos que los propios datos. El problema es **estable** frente a pequeñas perturbaciones.

Me quedo con la idea de fondo, que conecta con lo que hago ahora: una respuesta no vale solo por ser la mejor hoy, también importa cuánto aguanta cuando el mundo cambia un poco.

## Qué aporta a Marketing Science

Repartir un presupuesto entre canales con un modelo de respuesta es un problema de optimización con restricciones. Saber cuánto se mueve la solución cuando cambian los supuestos (curvas de saturación, presupuesto total, mínimos por canal) es lo que separa una recomendación robusta de una frágil.
