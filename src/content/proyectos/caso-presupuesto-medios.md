---
titulo: "¿Cómo repartir un presupuesto de medios?"
resumen: "Estimo lo que gana cada canal, busco el reparto que más gana y calculo de dónde quitar si recortan el presupuesto."
fecha: 2026-12-22
etiquetas: ["Optimización", "Marketing", "MATLAB"]
tema: "Optimización"
tipo: "Personal"
contexto: "Caso de uso de mi TFG con datos publicados y simulados (2026)"
repositorio: "https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/presupuesto-medios"
ficha:
  - { k: "Área", v: "Reparto de la inversión publicitaria" }
  - { k: "Objetivo", v: "Ganar lo máximo con cinco canales" }
  - { k: "Límites", v: "Presupuesto, lo que da de sí cada canal y un margen del 30 %" }
  - { k: "Datos", v: "Estudio Profit Ability 2 (141 marcas del Reino Unido) y un presupuesto simulado" }
  - { k: "Comprobación", v: "Resultado comprobado con dos métodos distintos" }
  - { k: "Herramientas", v: "MATLAB" }
visual: "presupuesto"
borrador: false
---

## La pregunta

Hay 1,79 millones de euros para publicidad y cinco canales. **¿Cuánto va a cada uno para ganar lo máximo? Y si recortan el presupuesto, ¿de dónde se quita?**

La dificultad es que en cada canal **los primeros euros rinden más que los últimos**. Al principio se llega a quien más responde. Después cuesta cada vez más.

> **Qué es real y qué no.** La rentabilidad y la saturación de cada canal salen de [Profit Ability 2](https://www.thinkbox.tv/research/thinkbox-research/profit-ability-2-the-new-business-case-for-advertising), un estudio con 141 marcas del Reino Unido. El importe total es simulado. La forma de las curvas y el margen del 30 % son decisiones mías. La empresa del ejemplo no existe.

## Qué límites hay

- **El presupuesto.** Entre los cinco canales no se pueden gastar más de 1,79 millones.
- **Lo que da de sí cada canal.** Cuanto más se invierte en él, menos aporta cada euro nuevo (gráfico 1).
- **Un margen del 30 %.** Ningún canal sube ni baja más de un 30 % respecto al reparto de partida, que sigue la media del estudio. Sin este límite, el cálculo multiplicaría por nueve la inversión en prensa, y ahí no hay datos que lo respalden.

## El mejor reparto

Inversión en euros al año:

| Canal | De partida | Mejor reparto | Rinde el último euro |
| --- | --- | --- | --- |
| Televisión | 830.000 | 902.000 | 1,60 € |
| Buscadores | 448.000 | 482.000 | 1,60 € |
| Redes sociales | 313.000 | 219.000 | 1,37 € |
| Prensa | 78.000 | 102.000 | 2,61 € |
| Exterior | 119.000 | 83.000 | 1,14 € |

Con el mismo dinero se ganan **75.000 € más**.

**Por qué este y no otro:** si el último euro rinde más en un canal que en otro, conviene moverlo. Aquí ya no se puede mejorar. Televisión y buscadores están empatados, prensa ha llegado a su máximo, y exterior y redes a su mínimo.

## Si recortan un 10 %

**De cada euro recortado, 81 céntimos salen de televisión y 19 de buscadores.** Los demás canales no se tocan.

- **¿Por qué más de televisión?** Se satura más despacio, así que quitarle dinero hace menos daño.
- **¿Por qué no de exterior y redes, que rinden menos?** Ya están en su mínimo. Si se pudiera negociar, sería lo primero que bajaría.
- **¿Cuánto se pierde?** Un 8,4 % del beneficio, no un 10 %, porque se quitan los euros que menos rendían.
- **¿Y si se quita del canal equivocado?** Quitarlo todo de televisión pierde solo 1.200 € más que la mejor opción. Quitarlo todo de buscadores pierde 26.000 € más, y además baja de su mínimo.

## Qué demuestra este trabajo

- **Convertir una duda de negocio en un cálculo.** El resultado dice cuánto va a cada canal y por qué.
- **Tener un plan para el recorte antes de que llegue.** Se sabe de dónde quitar y cuánto se pierde.
- **Revisar el plan si cambian los datos.** Si la televisión rindiera un 20 % menos, habría que mover 120.000 €, casi todo a buscadores.

## Hasta dónde vale

- Son promedios de grandes marcas británicas. Otra empresa, o el mercado español, puede ser muy distinta.
- Solo cuenta el beneficio a corto plazo, antes de restar la inversión, y no recoge que un canal ayude a otro.
- El dato más delicado es la rentabilidad de la televisión. El estudio lo encargó Thinkbox, la asociación de la televisión británica, y [Nielsen](https://www.nielsen.com/news-center/2022/nielsen-report-finds-underspending-in-50-of-media-plans-jeopardizing-maximum-roi) la sitúa bastante por debajo de las redes. Si acierta Nielsen, mantener este reparto costaría un 4,6 % del beneficio.

> **¿Buscas algo más técnico?** En GitHub hay [un problema más complejo](https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/plan-medios-audiencias), con 8 canales y 23 restricciones. Incluye el dibujo en 3D de los repartos posibles, la distancia al plan válido más cercano y al nuevo mejor plan, las fórmulas y el código. Usa datos simulados.

También está en GitHub la [versión en MATLAB de este caso](https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/presupuesto-medios).
