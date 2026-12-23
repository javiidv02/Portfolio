---
titulo: "¿Y si este año las reservas de verano se adelantan?"
resumen: "Una cadena hotelera reparte su presupuesto de anuncios día a día: el sistema calcula si las reservas vienen antes o después y qué campañas traen clientes nuevos."
fecha: 2026-12-23
etiquetas: ["Optimización", "Teoría de colas", "Marketing", "Python"]
tema: "Optimización"
tipo: "Personal"
contexto: "Caso práctico con datos simulados (2026)"
repositorio: "https://github.com/javiidv02/portfolio/tree/main/analisis/cola-presupuesto"
ficha:
  - { k: "Área", v: "Marketing digital de una cadena hotelera" }
  - { k: "Objetivo", v: "Conseguir más reservas directas con el mismo presupuesto" }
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
- **Los mostradores** son las campañas activas: buscadores, metabuscadores (comparadores como Google Hotels o Trivago), marca, remarketing, vídeo y redes.
- **El presupuesto** decide a cuánta gente puede atender cada mostrador.
- **Quien no encuentra nuestro anuncio** acaba en otro hotel o deja de buscar.

Verlo así ayuda a decidir. Abrir más mostradores no sirve si no hay gente. Atraer a más gente tampoco sirve si no se puede atender a la que ya ha entrado.

## Qué conviene hacer

Comparé cinco formas de repartir el mismo dinero en 64 temporadas simuladas:

| Forma de repartir | Beneficio de la temporada | Frente al plan fijo |
| --- | ---: | ---: |
| Plan fijo, según otros años | 428.000 € | |
| Regla sencilla: gastar más cuando hay más búsquedas | 460.000 € | +7,5 % |
| Plan de otros años, reajustado cada semana | 474.100 € | +10,8 % |
| Aprender cada día y cambiar el reparto cada semana | 495.600 € | +15,8 % |
| **Aprender cada día y cambiar el reparto cada día** | **503.200 €** | **+17,6 %** |

- **Lo primero es dejar de tener un plan fijo.** Reajustarlo cada semana ya sube el beneficio un 10,8 %.
- **Anticiparse añade unos 29.000 € más, otro 6 %.** El sistema mide cada día cuánta gente busca, calcula si el pico viene antes o después y guarda dinero para ese momento.
- **Compensa más si el pico vale más.** Aquí supongo que en el pico reserva un 40 % más de la gente que hace clic. Si se reservara igual todo el año, la ventaja bajaría del 6 % al 3 %.

## A qué campañas dar más dinero

Cada campaña recibe dinero mientras el siguiente euro rinda más que en cualquier otro sitio, u otro día:

- **Marca** es la que más rinde por euro, pero se llena pronto. Además, vive de la gente que le envían las demás.
- **Metabuscadores** compensa unos dos meses alrededor del pico. Trae sobre todo clientes que habrían reservado en un intermediario.
- **Buscadores** solo compensa las cinco semanas del pico. Es la que trae más clientes nuevos.

Con 300.000 euros y una temporada normal, el mejor reparto es un **49 % para buscadores, un 37 % para metabuscadores y un 14 % para marca**.

**Contar la comisión cambia la decisión.** Quien solo mirase las reservas nuevas lo pondría todo en buscadores. Con una comisión del 18 %, ganaría 316.000 € en lugar de 462.000 €, un 32 % menos.

También cambia cuántas campañas conviene tener abiertas:

| Presupuesto | Mejor número de campañas |
| --- | --- |
| De 25.000 a 100.000 € | 2: metabuscadores y marca |
| De 150.000 a 450.000 € | 3: se añade buscadores |
| Desde 600.000 € | 4: se añade remarketing |

**Vídeo y redes no entran en ningún caso.** Su función es atraer a más gente, y en este ejemplo cuesta más de lo que se gana en la temporada.

## Qué demuestra este trabajo

- **Medir lo que aporta cada venta, y no solo contarla.** Una reserva nueva y una que ya venía por un intermediario no valen lo mismo.
- **Entender el sistema antes de repartir.** El dinero va donde el siguiente euro rinde más, y eso cambia cuando una campaña se llena o llega el pico.
- **Compararse con rivales serios.** Ganar a un plan fijo es fácil. Lo que cuenta es cuánto se gana frente a un plan que ya se reajusta cada semana.

## Hasta dónde vale

- **El sistema tiene que conocer la forma habitual de la temporada.** Si el pico durara la mitad de lo previsto, aprender ganaría unos 39.700 € menos (un 11 %) que reajustar el plan cada semana.
- Con un pico de solo una semana casi no da tiempo a aprender, y la ventaja sobre la regla sencilla baja al 3 %.
- Supone que siempre quedan habitaciones y que nadie cancela. Con el hotel casi lleno, habría que conectar el plan con la ocupación y los precios.
- Qué parte de las reservas es nueva y cuál vendría de un intermediario es un supuesto. Habría que medirlo con un experimento.
- Solo cuenta las reservas de la temporada. No mide lo que el vídeo y las redes aportan a la marca a largo plazo.

> **¿Buscas algo más técnico?** En GitHub está [el caso completo](https://github.com/javiidv02/portfolio/tree/main/analisis/cola-presupuesto): el modelo de colas, la optimización con todas sus fórmulas, el aprendizaje diario, las comprobaciones, la sensibilidad a cada supuesto y el código.
