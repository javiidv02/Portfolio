---
titulo: "Si cambian los datos, ¿cuál es ahora el mejor plan?"
resumen: "Sigo el ejemplo de la fábrica de mi TFG para ver cuándo basta con ajustar el plan y cuándo conviene cambiarlo entero."
fecha: 2026-12-22
etiquetas: ["Optimización", "Programación lineal", "MATLAB"]
tema: "TFG"
tipo: "Personal"
contexto: "Continuación de mi TFG, desarrollada por mi cuenta (2026)"
repositorio: "https://github.com/javiidv02/modulo-lipschitz/tree/main/segunda-parte"
ficha:
  - { k: "Área", v: "Optimización" }
  - { k: "Pregunta", v: "Cuánto se mueve el mejor plan cuando cambian los pedidos o los costes" }
  - { k: "Datos", v: "Inventados, los mismos que en el ejemplo del TFG" }
  - { k: "Herramientas", v: "MATLAB" }
  - { k: "Estado", v: "El ejemplo está comprobado. La parte teórica es un borrador pendiente de revisión" }
visual: "optimo"
borrador: false
---

## La pregunta

En mi [TFG](/portfolio/tfg-modulo-lipschitz) calculé cuánto hay que mover un plan para que vuelva a ser **válido** cuando cambian los datos. Faltaba la otra mitad: que un plan sea válido no significa que sea **el mejor**.

Aquí sigo con la misma fábrica. Hace dos productos: cada unidad de P1 cuesta 5 € y cada unidad de P2, 4 €. Tiene que servir 30 unidades al día y quiere gastar lo mínimo. Hoy lo mejor es hacer solo P2, por 120 €.

## Si suben los pedidos

Mañana hay que servir 35 unidades. Hay dos formas de reaccionar:

| Opción | P1 | P2 | Coste |
| --- | --- | --- | --- |
| Tocar el plan lo menos posible | 2,5 | 32,5 | 142,50 € |
| Buscar el plan más barato | 0 | 35 | 140 € |

**Lo que enseña:** el arreglo más pequeño no siempre es el más barato. Aquí la diferencia es de 2,50 € al día. Compensa pagarla solo si cambiar más el plan también cuesta dinero.

## Si cambian los costes

Ahora los pedidos siguen en 30, pero P1 se abarata poco a poco.

- **De 5 € a 4,01 €, no cambia nada.** Lo mejor sigue siendo hacer solo P2.
- **A 4 €, da igual.** Los dos productos cuestan lo mismo.
- **A 3,99 €, cambia todo.** Lo mejor pasa a ser hacer solo P1.

**Lo que enseña:** dos céntimos pueden dar la vuelta al plan entero. Por eso conviene saber cuánto margen hay antes de ese punto. Aquí es de 1 € por unidad de P1.

## Para qué sirve en una empresa

- **Saber qué datos vigilar.** Si un coste está cerca del punto de cambio, merece la pena medirlo bien. Si está lejos, un pequeño error no afecta a la decisión.
- **No reaccionar de más.** Muchos cambios de precio no obligan a tocar el plan.
- **Decidir con las dos cifras delante.** Cuánto se ahorra con el nuevo plan y cuánto hay que cambiar para conseguirlo.

En marketing pasa lo mismo con dos canales que cuestan casi igual por contacto: una pequeña variación de precio puede cambiar cuál conviene más.

## Hasta dónde vale

- Es un ejemplo pequeño con datos inventados, pensado para que se vea en un gráfico.
- Solo cuenta el coste de fabricar. No incluye lo que cuesta cambiar de un plan a otro.

> **¿Buscas algo más técnico?** En GitHub están las fórmulas, las demostraciones y el código de la [segunda parte](https://github.com/javiidv02/modulo-lipschitz/tree/main/segunda-parte), todavía en borrador, y un [caso con 8 canales y 23 restricciones](https://github.com/javiidv02/modulo-lipschitz/tree/main/casos/plan-medios-audiencias).
