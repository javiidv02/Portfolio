---
titulo: "¿Y si este año la temporada se adelanta?"
resumen: "Un sistema mide cada día cuánta gente busca, calcula si la temporada viene antes o después y decide a qué campañas dar más dinero."
fecha: 2026-12-22
etiquetas: ["Optimización", "Teoría de colas", "Marketing", "Python"]
tema: "Optimización"
tipo: "Personal"
contexto: "Caso práctico con datos simulados (2026)"
repositorio: "https://github.com/javiidv02/portfolio/tree/main/analisis/cola-presupuesto"
ficha:
  - { k: "Área", v: "Planificación del presupuesto de medios" }
  - { k: "Objetivo", v: "Gastar cuando hay demanda, no cuando la hubo otros años" }
  - { k: "Método", v: "Teoría de colas, optimización y aprendizaje diario" }
  - { k: "Datos", v: "Simulados. La tienda no existe" }
  - { k: "Comprobación", v: "64 temporadas simuladas y contraste con fórmulas conocidas" }
  - { k: "Herramientas", v: "Python" }
visual: "demanda"
borrador: false
---

## La pregunta

Una tienda vende ventiladores y aire acondicionado por internet. Tiene 60.000 euros para anunciarse en la temporada y los reparte por semanas, según los picos de otros años.

El problema es que **el calor no llega siempre el mismo día**. Si se adelanta diez días, el dinero se gasta tarde. ¿Se puede corregir el plan sobre la marcha?

> **Qué es real y qué no.** La tienda y todas las cifras son inventadas. El método se podría aplicar con los datos de una cuenta de anuncios, que ya indica cuántas veces deja de aparecer por falta de presupuesto.

## El mercado funciona como una cola

Imagina una tienda física:

- **Las personas que entran** son quienes empiezan a buscar un ventilador ese día.
- **Los mostradores** son las campañas activas: buscadores, Shopping, marca, remarketing, vídeo y redes.
- **El presupuesto** decide a cuánta gente puede atender cada mostrador.
- **Quien no encuentra nuestro anuncio** acaba comprando en otro sitio o pierde el interés.

Verlo así ayuda a decidir. Abrir más mostradores no sirve si no hay gente. Atraer a más gente tampoco sirve si no se puede atender a la que ya ha entrado.

## Qué conviene hacer

Comparé cinco formas de repartir el mismo dinero en 64 temporadas simuladas:

| Forma de repartir | Beneficio de la temporada | Frente al plan fijo |
| --- | ---: | ---: |
| Plan fijo, según otros años | 83.800 € | |
| Plan de otros años, reajustado cada semana | 92.000 € | +9,7 % |
| Regla sencilla: gastar más cuando hay más búsquedas | 92.400 € | +10,2 % |
| Aprender cada día y cambiar el reparto cada semana | 96.200 € | +14,8 % |
| **Aprender cada día y cambiar el reparto cada día** | **97.900 €** | **+16,8 %** |

- **Lo primero es dejar de tener un plan fijo.** Reajustarlo cada semana, o seguir a las búsquedas, ya sube el beneficio alrededor de un 10 %.
- **Anticiparse añade unos 5.500 € más, otro 6 %.** El sistema mide cada día cuánta gente busca, calcula si el pico viene antes o después y guarda dinero para ese momento.
- **Solo compensa si el pico vale más.** Aquí supongo que en plena ola de calor compra un 40 % más de la gente que hace clic. Si se comprara igual todo el año, la ventaja sobre la regla sencilla bajaría del 6 % al 1 %.

## A qué campañas dar más dinero

Cada campaña recibe dinero mientras el siguiente euro rinda más que en cualquier otro sitio, u otro día:

- **Marca** es la que más rinde, pero se llena pronto. Además, vive de la gente que le envían las demás.
- **Shopping** compensa casi siempre.
- **Buscadores** solo compensa en el pico. El resto del tiempo es mejor guardar ese dinero.

Con 60.000 euros y una temporada normal, el mejor reparto es un **51,5 % para buscadores, un 33,4 % para Shopping y un 15,1 % para marca**.

También cambia cuántas conviene tener abiertas:

| Presupuesto | Mejor número de campañas |
| --- | --- |
| 5.000 € | 1: Shopping |
| De 10.000 a 20.000 € | 2: se añade marca |
| De 30.000 a 75.000 € | 3: se añade buscadores |
| Desde 90.000 € | 4: se añade remarketing |

**Vídeo y redes no entran en ningún caso.** Su función es atraer a más gente, y en este ejemplo cuesta más de lo que se gana en la temporada.

## Qué demuestra este trabajo

- **Entender el sistema antes de repartir.** El dinero va donde el siguiente euro rinde más, y eso cambia cuando una campaña se llena o llega el pico.
- **Compararse con rivales serios.** Ganar a un plan fijo es fácil. Lo que cuenta es cuánto se gana frente a una regla sencilla bien aplicada.
- **Saber cuándo la complejidad no compensa.** El caso dice cuándo hace falta un sistema así y cuándo sobra.

## Hasta dónde vale

- **El sistema tiene que conocer la forma habitual de la temporada.** Si el pico durara la mitad de lo previsto, aprender ganaría unos 5.700 € menos (un 9 %) que reajustar el plan cada semana.
- Con un pico de solo una semana no da tiempo a aprender, y la regla sencilla gana casi lo mismo.
- De las ventas de la campaña de marca solo cuento la mitad, porque muchas habrían llegado sin anuncio. Es un supuesto, y habría que medirlo con un experimento.
- Solo cuenta las ventas de la temporada. No mide lo que el vídeo y las redes aportan a la marca a largo plazo.

> **¿Buscas algo más técnico?** En GitHub está [el caso completo](https://github.com/javiidv02/portfolio/tree/main/analisis/cola-presupuesto): el modelo de colas, la optimización con todas sus fórmulas, el aprendizaje diario, las comprobaciones, la sensibilidad a cada supuesto y el código.
