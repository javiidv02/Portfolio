---
titulo: "¿Cuánto aguanta un presupuesto de medios?"
resumen: "Reparto un presupuesto anual entre canales y calculo cuánto hay que rehacerlo si lo recortan o si las rentabilidades fallan."
fecha: 2026-12-22
etiquetas: ["Optimización", "Marketing", "MATLAB"]
tipo: "Personal"
contexto: "Caso de uso de mi TFG con datos publicados y simulados (2026)"
repositorio: "https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/presupuesto-medios"
ficha:
  - { k: "Área", v: "Optimización aplicada a la inversión en medios" }
  - { k: "Datos", v: "Profit Ability 2 (141 marcas del Reino Unido) y datos simulados de Robyn" }
  - { k: "Modelo", v: "Optimización cóncava: 5 canales, 4 trimestres y 35 límites" }
  - { k: "Medidas", v: "Módulo de Lipschitz del conjunto factible y del óptimo" }
  - { k: "Validación", v: "Condiciones KKT, diferencias finitas y cambios al azar" }
  - { k: "Herramientas", v: "MATLAB: fmincon, quadprog" }
visual: "presupuesto"
borrador: false
---

## La pregunta

Una empresa aprueba su presupuesto anual de publicidad. Después llegan los imprevistos: un recorte, un contrato que sube su mínimo o un trimestre con menos caja. Quien lo gestiona necesita saber **cuánto hay que rehacer el plan, y si merece la pena**.

Este caso lleva la idea de mi [TFG](/portfolio/tfg-modulo-lipschitz) a esa decisión.

> **Qué es real y qué no.** La rentabilidad de cada canal sale de [Profit Ability 2](https://www.thinkbox.tv/research/thinkbox-research/profit-ability-2-the-new-business-case-for-advertising), un estudio con 141 marcas del Reino Unido. El importe total y la estacionalidad son datos simulados, y los límites de negocio son hipótesis mías. La empresa del ejemplo no existe.

## Qué rinde cada canal

| Canal | Beneficio medio por euro | Beneficio del último euro |
| --- | --- | --- |
| Prensa | 2,74 € | 2,64 € |
| Buscadores | 2,29 € | 1,61 € |
| Televisión | 1,82 € | 1,60 € |
| Redes sociales | 1,62 € | 1,13 € |
| Exterior | 1,19 € | 1,07 € |

Es el beneficio a corto plazo, antes de restar la inversión: con 1 € se recupera lo gastado. La primera columna es del estudio y la segunda es un cálculo mío a partir de sus datos de saturación.

**Lo que enseña:** la media engaña. Buscadores rinde más que televisión, pero está más cerca de saturarse, así que el siguiente euro vale casi lo mismo en los dos.

## Qué plan sale

Con el mismo presupuesto, conviene subir prensa y televisión, dejar buscadores casi igual y bajar redes y exterior. El beneficio pasa de 1,90 € a **2,00 € por euro invertido**.

## Qué pasa si algo cambia

- **Recortan un 5 %.** Quitar esos 89.000 € basta para cumplir los límites. Para volver al mejor plan hay que cambiar 105.000 €, porque también conviene recolocar parte de lo que queda.
- **Las rentabilidades están mal estimadas.** Con un error típico del 20 % en cada canal, mantener el plan cuesta un 0,7 % del beneficio en el caso mediano. En uno de cada veinte casos cuesta más del 2,9 %.
- **La televisión rinde menos de lo que dice el estudio.** Lo encargó Thinkbox, la asociación de la televisión británica, y [Nielsen](https://www.nielsen.com/news-center/2022/nielsen-report-finds-underspending-in-50-of-media-plans-jeopardizing-maximum-roi) atribuye a las redes 1,7 veces la rentabilidad de la televisión. Si acierta Nielsen, mantener el plan cuesta un 3,7 %.

**Lo que enseña:** el plan aguanta bien los errores moderados. El dato que convendría medir primero es la rentabilidad de la televisión.

## Hasta dónde vale

- Son promedios de grandes marcas británicas. Otra empresa, o el mercado español, puede ser muy distinta.
- Solo cuenta el beneficio a corto plazo.
- No tiene en cuenta que un canal ayude a otro.

> **¿Prefieres la versión técnica?** El modelo, el código en MATLAB, las fuentes y las comprobaciones están en [GitHub](https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/presupuesto-medios).
