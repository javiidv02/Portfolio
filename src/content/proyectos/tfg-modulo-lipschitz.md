---
titulo: "TFG: ¿Cuánto hay que reajustar un plan si cambian los datos?"
resumen: "Calculo cuánto hay que corregir un plan de producción cuando cambian sus límites, para que siga siendo viable."
fecha: 2025-07-01
etiquetas: ["Optimización", "Programación lineal", "MATLAB"]
tema: "TFG"
tipo: "TFG"
contexto: "Trabajo de Fin de Grado, Universidad Miguel Hernández de Elche (2025)"
documento: "https://dspace.umh.es/server/api/core/bitstreams/7e7241f1-c61c-4d48-8f1c-339094b4c777/content"
documentoTexto: "Leer el TFG (PDF)"
repositorio: "https://github.com/javiidv02/modulo-lipschitz"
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

## La pregunta

Una empresa calcula su plan de producción con unos datos: cuánta materia prima tiene, cuánto puede fabricar y qué pedidos debe servir. Esos datos cambian, y un plan que ayer era bueno puede dejar de cumplir las condiciones.

Mi TFG, dirigido por la profesora M. J. Cánovas en la Universidad Miguel Hernández, responde a una pregunta concreta: **por cada unidad que cambie un límite, ¿cuánto hay que mover el plan, como mucho, para que vuelva a ser válido?** Ese número se llama *módulo de Lipschitz*. Cuanto más pequeño es, menos hay que tocar el plan.

## Un ejemplo para verlo

Una fábrica hace dos productos. Cada unidad de P1 cuesta 5 € y cada unidad de P2, 4 €. Quiere gastar lo mínimo, pero tiene límites diarios:

- **Material:** hay 100 kg. P1 gasta 2 kg por unidad y P2, 1 kg.
- **Capacidad:** como máximo, 40 unidades de P1 y 60 de P2.
- **Pedidos:** hay que servir al menos 30 unidades en total.

Lo más barato es fabricar 30 unidades de P2, por 120 € al día. Ese plan cumple los pedidos justo, sin margen. Si mañana hay que servir 35, deja de valer.

El módulo de Lipschitz, 0,71, anticipa el ajuste: 5 unidades más de pedidos por 0,71 son unos **3,5 de distancia** en el gráfico. Al calcularlo, el plan válido más cercano es fabricar 2,5 unidades más de cada producto, y está justo a esa distancia.

## Qué significa cada cosa

- **Programación lineal.** Un método para encontrar la mejor decisión cuando hay límites que respetar. *En la fábrica:* gastar lo mínimo sin incumplir nada.
- **Conjunto factible.** Todos los planes que cumplen las condiciones, sean baratos o caros. *En la fábrica:* la zona sombreada del gráfico.
- **Restricción activa.** Una condición que el plan cumple justo, sin margen. *En la fábrica:* los pedidos mínimos. De material, en cambio, sobran 70 kg.
- **Perturbación.** Un cambio pequeño en uno de los datos. *En la fábrica:* pasar de 30 a 35 unidades de pedidos.
- **Módulo de Lipschitz.** Cuánto hay que mover el plan, como máximo, por cada unidad de cambio. *En la fábrica:* 0,71.

## Qué hice

1. Estudié la teoría que explica cómo cambia el conjunto de planes posibles cuando se mueven los datos.
2. Programé en **MATLAB** una fórmula ya demostrada por otros investigadores, que permite calcular el módulo sin probar todos los cambios posibles.
3. La apliqué al caso de la fábrica e interpreté el resultado en términos de negocio.

## Cómo leer el resultado

- **Qué dice.** Que un cambio pequeño en los límites obliga a un ajuste pequeño y proporcional. El plan no se rompe de golpe.
- **Qué no dice.** Cuál es el nuevo plan más barato. Eso hay que volver a calcularlo: con 35 unidades sería fabricar solo P2, por 140 €. Lo cuento en [Si cambian los datos, ¿cuál es ahora el mejor plan?](/portfolio/tfg-segunda-parte).
- **Hasta dónde vale.** Es una medida local, pensada para cambios pequeños alrededor del plan estudiado.

## La misma idea en marketing

La fórmula no sabe si el plan es de una fábrica o de una campaña: solo mira los límites. Estos dos ejemplos son igual de sencillos y usan datos inventados.

### Repartir un presupuesto

Hay 10.000 € para anuncios en buscadores y en redes sociales. Cada 1.000 € traen 40 contactos en buscadores y 30 en redes, y a redes deben ir al menos 3.000 €. El mejor reparto es **7.000 € en buscadores y 3.000 € en redes**, con 370 contactos.

Ese reparto cumple justo los dos límites, y el módulo es **2,24**. ¿Qué pasa si cada límite se endurece en 1.000 €?

| Qué cambia | Reparto válido más cercano | Distancia |
| --- | --- | --- |
| Baja el presupuesto | 6.000 € y 3.000 € | 1 |
| Sube el mínimo en redes | 6.000 € y 4.000 € | 1,41 |
| Las dos cosas a la vez | 5.000 € y 4.000 € | 2,24 |

La distancia se mide en miles de euros. **Lo que enseña:** dos recortes pequeños que coinciden obligan a un ajuste mayor que cualquiera de ellos por separado. El módulo avisa de ese peor caso antes de que ocurra.

### Llegar a un mínimo de público

Una campaña debe sumar 60.000 impactos. Un día de anuncios en redes consigue 3.000 y cuesta 100 €; uno de vídeo consigue 4.000 y cuesta 200 €. Ya hay 3 días de vídeo contratados. Lo más barato es **16 días en redes y los 3 de vídeo**, por 2.200 €.

El módulo es **0,2** días por cada 1.000 impactos. Si se piden 5.000 más, el ajuste mínimo es de 0,2 × 5 = 1: por ejemplo, 0,6 días más en redes y 0,8 más en vídeo.

**Lo que enseña:** aquí el plan absorbe bien el cambio, porque cada día de anuncios suma muchos impactos.

Los módulos de ejemplos distintos no se comparan entre sí, porque cada uno tiene sus unidades. Sirven para saber, dentro de cada plan, cuánto puede costar un cambio.

**¿Y en un caso más completo?** En [¿Cómo repartir un presupuesto de medios?](/portfolio/caso-presupuesto-medios) optimizo el reparto entre cinco canales y calculo qué hacer si lo recortan. Para algo más técnico, en GitHub hay un [caso con 8 canales y 23 restricciones](https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/plan-medios-audiencias) y la [segunda parte del trabajo](https://github.com/javiidv02/modulo-lipschitz/tree/main/segunda-parte), todavía en borrador.

> **¿Prefieres la versión técnica?** El código en MATLAB de los tres ejemplos, las comprobaciones y la memoria completa están en [GitHub](https://github.com/javiidv02/modulo-lipschitz).

## Detalle técnico

Esta parte es para quien quiera ver las matemáticas.

- **Planteamiento.** $x_1$ y $x_2$ son las unidades diarias de P1 y P2:

  $$
  \begin{aligned}
  \min_{x}\;\; & 5x_1 + 4x_2 \\
  \text{s.a.}\;\; & 2x_1 + x_2 \le 100 \\
  & x_1 \le 40,\quad x_2 \le 60 \\
  & x_1 + x_2 \ge 30,\quad x \ge 0
  \end{aligned}
  $$

- **Qué se mide.** En el problema $\pi(c, b)$, minimizar $c^\top x$ sujeto a $Ax \le b$, estudio cómo cambia el conjunto factible $F(b)$ al perturbar $b$. En el caso de la fábrica solo se perturban el material y los pedidos; las cotas de capacidad y $x \ge 0$ se mantienen fijas. El módulo de Lipschitz es el ínfimo de las constantes $K$ que cumplen la propiedad de Aubin:

  $$
  d\big(x^2, F(b^1)\big) \le K \,\lVert b^2 - b^1 \rVert_\infty
  $$

  para $b^1, b^2$ cerca de $\bar b$ y $x^2 \in F(b^2)$ cerca de $\bar x$.

- **Cómo se calcula.** Por el teorema de Cánovas, Dontchev, López y Parra, es el inverso de la distancia del origen a la envoltura convexa de los coeficientes de las restricciones activas:

  $$
  \begin{aligned}
  \operatorname{lip} F(\bar b, \bar x) &= \frac{1}{d\big(0,\, C_b(\bar x)\big)} \\[4pt]
  C_b(\bar x) &= \operatorname{conv}\{a_i : i \in I_b(\bar x)\}
  \end{aligned}
  $$

- **En MATLAB.** `linprog` da el plan óptimo y las restricciones activas. `quadprog` calcula la distancia mínima, que es un problema cuadrático.
- **En la fábrica.** $\bar x = (0, 30)$, con coste 120 €. La única restricción perturbada activa es $-x_1 - x_2 \le -30$, con multiplicador $\lambda = 4$: cada unidad más de pedidos cuesta 4 €. La distancia es $\lVert(-1, -1)\rVert = \sqrt{2}$, así que $\operatorname{lip} F(\bar b, \bar x) = 1/\sqrt{2} \approx 0{,}7071$.
