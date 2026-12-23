---
titulo: "¿Y si este año las reservas de verano se adelantan?"
resumen: "Reparto los anuncios de una cadena hotelera ficticia y corrijo el plan cada día según se adelanten o retrasen las reservas. En la simulación gano un 17,6 % más que con un plan fijo y un 3,3 % más que con una buena regla sencilla."
fecha: 2026-12-23
etiquetas: ["Optimización", "Teoría de colas", "Marketing", "Python"]
tema: "Optimización"
tipo: "Personal"
contexto: "Caso práctico con datos simulados (2026)"
repositorio: "https://github.com/javiidv02/portfolio/tree/main/analisis/cola-presupuesto"
ficha:
  - { k: "Área", v: "Marketing digital de una cadena hotelera" }
  - { k: "Objetivo", v: "Ganar más con el mismo presupuesto de anuncios" }
  - { k: "Método", v: "Teoría de colas, optimización y aprendizaje diario" }
  - { k: "Datos", v: "Simulados. La cadena no existe" }
  - { k: "Comprobación", v: "64 temporadas simuladas y contraste con fórmulas conocidas" }
  - { k: "Herramientas", v: "Python" }
visual: "demanda"
borrador: false
---

## La pregunta

Una cadena de hoteles de playa tiene 300.000 euros para anunciar su verano. Los reparte por semanas, según cuándo reservó la gente otros años.

Hay dos problemas:

- **La gente no reserva siempre en las mismas fechas.** Si el pico se adelanta diez días, el dinero se gasta tarde.
- **No todas las reservas valen lo mismo.** Unas llenan una habitación que se habría quedado vacía. Otras habrían llegado igualmente por Booking o Expedia, y el hotel solo se ahorra la comisión.

¿Se puede corregir el plan sobre la marcha y poner el dinero donde más aporta?

> **Qué es real y qué no.** La cadena y sus cifras son inventadas. El precio por noche y la comisión son supuestos, elegidos cerca de [los datos del INE](https://ine.es/dyngs/Prensa/CTH0826.htm) y de [lo que se publica en el sector](https://www.hotel-online.com/news/what-otas-actually-cost-in-2026).

## El mercado funciona como una cola

Imagina la recepción de un hotel:

- **Las personas que entran** son quienes empiezan a buscar hotel ese día.
- **Los mostradores** son las campañas activas: buscadores (anuncios en Google), metabuscadores (comparadores como Google Hotels o Trivago), marca (anuncios para quien ya busca el nombre del hotel), remarketing (anuncios para quien ya visitó la web), vídeo y redes.
- **El presupuesto** decide a cuánta gente puede atender cada mostrador.
- **Quien no encuentra nuestro anuncio** acaba en otro hotel o deja de buscar.

Verlo así ayuda a decidir. Abrir más mostradores no sirve si no hay gente. Atraer a más gente tampoco sirve si no se puede atender a la que ya ha entrado.

## Qué conviene hacer

Comparé cinco formas de repartir el mismo presupuesto en 64 temporadas simuladas:

| Forma de repartir | Beneficio de la temporada | Frente al plan fijo |
| --- | ---: | ---: |
| Plan fijo, según otros años | 428.000 € | |
| Reajuste semanal del plan de otros años | 474.100 € | +10,8 % |
| Regla sencilla: gastar más cuando hay más búsquedas, revisada cada semana | 487.200 € | +13,8 % |
| Aprender cada día y cambiar el reparto cada semana | 495.600 € | +15,8 % |
| **Aprender cada día y cambiar el reparto cada día** | **503.200 €** | **+17,6 %** |

- **Lo primero es dejar de tener un plan fijo.** Una regla sencilla, revisada cada semana, ya sube el beneficio un 13,8 %.
- **Anticiparse añade unos 16.000 € más, un 3,3 % sobre esa regla.** El sistema mide cada día cuánta gente busca, calcula si el pico viene antes o después y guarda dinero para ese momento.
- **Compensa si el pico vale más.** Aquí supongo que en el pico, por cada clic, se reserva un 40 % más que en temporada baja. Si se reservara igual todo el año, la ventaja sobre la regla sería del 0,7 % y no merecería la pena.

## A qué campañas dar más dinero

Cada campaña recibe dinero mientras el siguiente euro rinda más que en cualquier otro sitio, u otro día:

- **La campaña de marca** es la que más rinde por euro, pero llega pronto a toda la gente que puede.
- **La de metabuscadores** compensa unos dos meses alrededor del pico. Trae sobre todo clientes que habrían reservado en un intermediario.
- **La de buscadores** solo compensa las cinco semanas del pico. Es la que trae más clientes nuevos.

Con estos supuestos, 300.000 euros y una temporada normal, el mejor reparto es un **49 % para buscadores, un 37 % para metabuscadores y un 14 % para marca**.

**Ese reparto depende mucho de los datos.** Si de cada 100 clics en metabuscadores salieran 2 reservas, en lugar de 1,2, buscadores se quedaría sin dinero. Por eso un hotel tendría que medirlo antes de decidir.

**Contar la comisión cambia la decisión.** Quien solo mirase las reservas nuevas lo pondría todo en buscadores. Con una comisión del 18 %, ganaría 316.000 € en lugar de 462.000 €, un 32 % menos. Son cifras de una temporada media y descuentan el coste fijo de cada campaña, por eso no coinciden con la tabla anterior.

También cambia cuántas campañas conviene tener abiertas:

| Presupuesto | Mejor número de campañas |
| :--- | :--- |
| De 25.000 a 100.000 € | 2: metabuscadores y marca |
| De 150.000 a 450.000 € | 3: se añade buscadores |
| De 600.000 a 900.000 € | 4: se añade remarketing |

**Vídeo y redes no entran con ninguno de estos presupuestos.** Su función es atraer a más gente, y en este ejemplo cuesta más de lo que se gana en la temporada.

## Qué demuestra este trabajo

- **Sé convertir un problema de negocio en un modelo.** Distingo una reserva nueva de una que ya venía por un intermediario, porque no valen lo mismo.
- **Explico por qué se toma cada decisión.** El dinero va donde el siguiente euro rinde más, y eso cambia cuando llega el pico o cuando una campaña ya no alcanza a más gente.
- **Comparo mis resultados con alternativas serias.** Ganar a un plan fijo es fácil. También mido cuánto se gana frente a una buena regla sencilla y digo cuándo el sistema pierde.

## Hasta dónde vale

- **El sistema tiene que conocer la forma habitual de la temporada.** Si el pico durara la mitad de lo previsto, ganaría un 11 % menos que el reajuste semanal y un 9,5 % menos que la regla sencilla.
- Si se equivoca en otros datos, como el tiempo que la gente pasa buscando, la ventaja sobre la regla desaparece.
- Supone que siempre quedan habitaciones, que nadie cancela y que la web tiene el mismo precio que los intermediarios. Con el hotel casi lleno, habría que conectar el plan con la ocupación y los precios.
- Qué parte de las reservas es nueva y cuál vendría de un intermediario es un supuesto. Habría que medirlo con un experimento.
- Solo cuenta las reservas de la temporada. No mide lo que el vídeo y las redes aportan a la imagen de la cadena a largo plazo.

> **¿Buscas algo más técnico?** En GitHub está [el caso completo](https://github.com/javiidv02/portfolio/tree/main/analisis/cola-presupuesto): el modelo de colas, la optimización con todas sus fórmulas, el aprendizaje diario, las comprobaciones, la sensibilidad a cada supuesto y el código.
