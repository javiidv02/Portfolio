# Un presupuesto que se anticipa a la demanda

Una cadena hotelera reparte por semanas el presupuesto con el que anuncia su verano, copiando los picos del año anterior. Si la gente reserva antes o después, el dinero llega a destiempo. Además, no todas las reservas directas valen lo mismo: unas llenan una habitación que se habría quedado vacía y otras solo ahorran la comisión de un intermediario como Booking o Expedia. Este caso trata **el mercado como una red de colas**: las personas llegan, buscan durante unos días y se marchan si nadie las atiende. Las campañas activas son los puntos de atención y el presupuesto es su capacidad. Con ese modelo, un programa lineal decide **a qué campañas dar más dinero, a cuáles no y cuándo**, y un filtro bayesiano aprende cada día si el empuje estacional viene antes o después de lo previsto.

La pregunta de fondo es cuánto aporta anticiparse frente a alternativas más sencillas.

> **Datos simulados.** La cadena hotelera, sus campañas y todos los parámetros de [`config.json`](config.json) son inventados. El precio por noche y la comisión se han elegido a partir de dos referencias públicas, citadas en la [sección 1](#1-el-mercado-como-una-red-de-colas). El caso muestra un método y no el resultado de ninguna empresa.

La versión sencilla, con un gráfico interactivo, está en [mi web](https://mi-portfolio-neon-chi.vercel.app/portfolio/presupuesto-que-se-anticipa).

![Una temporada en la que el empuje se adelanta](figuras/temporada.png)

## Resultado

Cadena de hoteles de playa, campaña de reservas de verano de 119 días, 300.000 € de presupuesto y 64 temporadas simuladas por escenario. Todas las formas de decidir tienen el mismo presupuesto y se enfrentan a los mismos mercados.

**Si en el pico se reserva más** (un 40 % más por clic, el supuesto de partida):

| Forma de decidir | Beneficio medio | Frente al plan fijo | Percentil 10 | Diferencia con aprender y decidir a diario (IC 95 %) |
| --- | --- | --- | --- | --- |
| Plan fijo con el histórico | 428.028 € |  | 332.239 € | −75.216 ± 14.044 € |
| Histórico, reajustado cada semana | 474.136 € | +10,8 % | 397.838 € | −29.108 ± 7.531 € |
| Regla que sigue a la demanda, revisada cada semana | 487.176 € | +13,8 % | 396.963 € | −16.068 ± 5.992 € |
| Aprender a diario, decidir cada semana | 495.579 € | +15,8 % | 417.271 € | −7.664 ± 952 € |
| **Aprender y decidir a diario** | 503.244 € | +17,6 % | 423.968 € |  |
| Con la demanda conocida (referencia) | 510.125 € | +19,2 % | 431.265 € | +6.881 ± 1.331 € |

**Si se reserva igual todo el año:**

| Forma de decidir | Beneficio medio | Frente al plan fijo | Percentil 10 | Diferencia con aprender y decidir a diario (IC 95 %) |
| --- | --- | --- | --- | --- |
| Plan fijo con el histórico | 284.732 € |  | 253.553 € | −35.024 ± 4.968 € |
| Histórico, reajustado cada semana | 309.665 € | +8,8 % | 296.196 € | −10.092 ± 3.054 € |
| Regla que sigue a la demanda, revisada cada semana | 317.564 € | +11,5 % | 311.924 € | −2.193 ± 783 € |
| Aprender a diario, decidir cada semana | 316.502 € | +11,2 % | 309.678 € | −3.254 ± 385 € |
| **Aprender y decidir a diario** | 319.756 € | +12,3 % | 313.628 € |  |
| Con la demanda conocida (referencia) | 322.089 € | +13,1 % | 314.182 € | +2.333 ± 710 € |

![Comparación de las formas de decidir](figuras/politicas.png)

Las dos alternativas serias son estas:

- **Histórico reajustado.** Cada semana reparte de nuevo el dinero que queda con la forma de la temporada de otros años y las búsquedas que mide ese día.
- **Regla que sigue a la demanda.** Cada semana calcula, también con el calendario de otros años, el retorno mínimo que debe dar un euro. Compra todo lo que lo supera, así que el gasto sube y baja con las búsquedas. Solo Buscadores lleva un tope diario. Conoce la tasa de reserva de cada día, como haría la puja automática.

Conclusiones:

1. **El plan fijo es el peor en los dos escenarios.** Reajustarlo cada semana añade 46.108 € (+10,8 %). Una parte se debe a que el plan fijo no llega a gastarlo todo: usa 267.447 € de media, de 300.000 €.
2. **La mayor parte de la mejora no necesita aprendizaje.** La regla revisada cada semana añade 59.148 € al plan fijo (+13,8 %) y supera al histórico reajustado.
3. **Si el dinero vale más unos días que otros, anticiparse añade algo más.** Aprender y decidir a diario gana 16.068 € más que la regla (+3,3 %) y 29.108 € más que el histórico reajustado (+6,1 %). Hay que decidir cuánto guardar, y para eso ayuda saber cuándo llega el pico y cómo será.
4. **Si el dinero vale lo mismo todo el año, basta con la regla.** La ventaja sobre ella es de 2.193 € (+0,7 %), que difícilmente pagaría el sistema.
5. **Aprender y decidir a diario se complementan.** De los 29.108 € de ventaja sobre el histórico reajustado, 21.444 € vienen de aprender y 7.664 € de decidir cada día en lugar de cada semana. En el segundo escenario, aprender sin decidir a diario no alcanza a la regla.

La regla se revisaba al principio una sola vez, al empezar la temporada. Así dejaba dinero sin gastar en las temporadas flojas y la ventaja del sistema parecía mayor (+9,4 %). Se cambió para compararlo con un rival mejor.

El beneficio es el valor de las reservas menos el gasto en anuncios. Se calcula con la tasa de reserva esperada de las personas atendidas, y no con las reservas sorteadas. Así se quita ruido a la comparación sin cambiar su media.

Los intervalos miden solo el error de simulación. Lo que cambia con los supuestos está en la [sección 6](#6-cuándo-funciona-y-cuándo-no).

## 1. El mercado como una red de colas

```mermaid
flowchart LR
  M["Mercado<br/>llegadas λ(t)"] --> N1(["Cola 1: interesados<br/>N₁"])
  C["Captación<br/>Vídeo, Redes"] -. "llegadas con retraso" .-> N1
  N1 --> S1["Servidores<br/>Buscadores, Metabuscadores"]
  S1 -- reserva --> V["Reserva directa"]
  S1 -- visita y compara --> N2(["Cola 2: comparando<br/>N₂"])
  S1 -- sigue buscando --> N1
  N2 --> S2["Servidores<br/>Marca, Remarketing"]
  S2 -- reserva --> V
  N1 -. "abandono θ₁" .-> X["Reserva en otro hotel<br/>o pierde el interés"]
  N2 -. "abandono θ₂" .-> X
```

| Teoría de colas | En una cuenta de medios |
| --- | --- |
| Tasa de llegadas $\lambda(t)$ | Personas que empiezan a buscar hotel cada día |
| Clientes en el sistema $N(t)$ | Personas que están buscando ahora |
| Puntos de atención | Campañas activas |
| Capacidad de servicio | Presupuesto diario dividido entre el coste por clic |
| Demanda sin atender hoy | Impresiones perdidas por presupuesto o por ranking |
| Abandono $\theta$ | Quien reserva en otro hotel o pierde el interés |
| Capacidad ociosa | Campaña con más presupuesto que gente a la que llegar |

Nadie hace cola para ver un anuncio, así que la espera es una abstracción: es el tiempo que una persona sigue interesada. Lo que el modelo toma de la teoría de colas es la dinámica de llegadas, servicio limitado y abandono, en su versión fluida. Google Ads publica el [porcentaje de impresiones perdidas por presupuesto y por ranking](https://support.google.com/google-ads/answer/7103314?hl=en), que mide la demanda que se deja sin atender. No equivale a clientes perdidos: quien no vio el anuncio hoy puede verlo mañana. Lo que se pierde de verdad es el abandono.

**La saturación publicitaria es otra cosa.** Aquí significa que cada clic adicional cuesta más, porque ya se ha llegado a la gente fácil. Se modela con los tramos de coste de la sección 2.

**Llegadas.** Con $\delta$ días de desfase, intensidad $A e^{a}$, efecto $w$ del día de la semana y ruido autorregresivo $\varepsilon_t$,

```math
\lambda_t = \lambda_0\, w_{t \bmod 7}\left(1 + A e^{a}\, f(t-\delta)\right) e^{\varepsilon_t}, \qquad \delta \sim N(0, 10^2),\quad a \sim N(0, 0{,}25^2),
```

donde $f$ es una campana asimétrica, con una desviación típica de 11 días en la subida y de 20 en la bajada. Es una temporada muy marcada: la sección 6 prueba otra con la mitad de empuje.

**Cuánto vale una reserva directa.** Depende de lo que habría hecho el cliente sin el anuncio:

- **No habría reservado en la cadena.** La reserva deja su margen, $g$ por euro.
- **Habría reservado en un intermediario.** El hotel ya tenía a ese cliente y solo se ahorra la comisión, $\gamma$ por euro.
- **Habría reservado igual en la web del hotel.** El anuncio no aporta nada.

Con importe medio $R$ y proporciones $\iota_j$ y $\omega_j$ para los dos primeros casos, una reserva de la campaña $j$ vale

```math
m_j = R\,(\iota_j\, g + \omega_j\, \gamma).
```

| Campaña | Reserva nueva $\iota_j$ | Vendría de un intermediario $\omega_j$ | Habría reservado igual | Valor $m_j$ |
| --- | --- | --- | --- | --- |
| Buscadores | 55 % | 35 % | 10 % | 186,3 € |
| Metabuscadores | 30 % | 60 % | 10 % | 145,8 € |
| Remarketing | 20 % | 35 % | 45 % | 91,8 € |
| Marca | 5 % | 55 % | 40 % | 72,9 € |

Se supone una estancia de $R$ = 600 € (cuatro noches a 150 €), un margen $g$ del 45 %, prudente para una habitación que se habría quedado vacía, y una comisión $\gamma$ del 18 %. Como referencia, los hoteles españoles facturaron de media [166,9 € por habitación ocupada en agosto de 2026](https://ine.es/dyngs/Prensa/CTH0826.htm), y un consultor del sector sitúa las comisiones [entre el 15 y el 25 %](https://www.hotel-online.com/news/what-otas-actually-cost-in-2026).

Las proporciones son supuestos, y son el dato más delicado del caso. En el conocido [experimento de eBay](https://www.nber.org/papers/w20171), los anuncios de marca no tuvieron un beneficio medible a corto plazo. Los demás sí atrajeron a usuarios nuevos, pero su rentabilidad media fue negativa, porque casi todo el gasto iba a clientes frecuentes. El 55 % de reservas nuevas de Buscadores puede ser optimista. En un hotel la duda es otra: quien busca su nombre puede acabar en el anuncio de un intermediario. Para medirlo habría que apagar la campaña en algunas zonas y comparar las reservas totales, también las de los intermediarios.

**Dinámica.** Si $x_{jt}$ son las personas atendidas por la estrategia $j$, $v_j$ la proporción que sigue en la misma cola y $s_j$ la que pasa a comparar,

```math
N_{1,t+1} = (1-\theta_1)\Big(N_{1t} - \sum_{j \in S_1} (1-v_j)\,x_{jt}\Big) + \lambda_{t+1} + \sum_{c} \frac{G_{ct}}{r_c},
```

```math
N_{2,t+1} = (1-\theta_2)\Big(N_{2t} - \sum_{j \in S_2} (1-v_j)\,x_{jt}\Big) + \sum_{j\in S_1} s_j\, x_{jt}.
```

$S_1$ y $S_2$ son las campañas que atienden cada cola. $G_{ct}$ son las personas a las que la captación $c$ ha despertado interés y que todavía no han empezado a buscar:

```math
G_{c,t+1} = \Big(1-\frac{1}{r_c}\Big) G_{ct} + i_c\,\varphi_t\, x_{ct}.
```

Empiezan a buscar con un retraso medio de $r_c$ días: 7 en vídeo y 3 en redes. De cada 100 personas alcanzadas se interesan 5 ($i_c$) en un pico normal y 2 en el valle. Ese ajuste, $\varphi_t$, va de 0,4 a 1 (1,3 como mucho) y es otro supuesto: hace menos útiles el vídeo y las redes fuera de temporada.

**La cola va por detrás de las llegadas.** Si cada día sigue en ella una proporción $r$ y la demanda oscila con frecuencia $\psi$, el retraso es

```math
\text{retraso} = \frac{\arg\left(e^{i\psi} - r\right)}{\psi} - 1 \;\approx\; \frac{r}{1-r}\ \text{días},
```

unos 3 días con los parámetros del caso y sin anuncios. Las campañas de búsqueda deben seguir a la cola, y no a las llegadas. Las de captación deben adelantarse, porque su efecto tarda.

**La gente reserva más en el pico.** Al principio muchos solo miran; cuando se acerca el verano, se deciden. La tasa de reserva de cada campaña se multiplica por $\rho_t$, que vale 1 en el valle, 1,4 en un pico normal y 1,6 como mucho. Se puede leer como el aumento de la conversión una vez descontado lo que sube el clic. Este supuesto decide el resultado, así que todo se calcula también con $\rho_t = 1$.

## 2. La decisión: un programa lineal

Cada campaña tiene tres tramos de coste, $c_j\tau_k$ con $\tau = (1;\ 1{,}7;\ 3)$, y cada tramo alcanza como mucho a una parte $\alpha_{jk}$ de la cola. Llegar a la gente fácil es barato e insistir para llegar a todos es caro. Con valor por reserva $m_j$, tasa de reserva $p_j$ y presupuesto restante $B$,

```math
\max_{x,\,b \ge 0}\ \sum_{t,j,k} \left(m_j\, p_j \rho_t - c_j \tau_k\right) x_{jkt}
```

```math
\text{sujeto a}\quad \sum_k c_j\tau_k\, x_{jkt} \le b_{jt},\qquad \sum_{j,t} b_{jt} \le B \quad [\mu],
```

```math
x_{jkt} \le \alpha_{jk} N_{q(j),t},\qquad \sum_{j\in S_q,k} x_{jkt} \le \kappa_q N_{qt},\qquad b_{j,t+1} \le 1{,}25\, b_{jt} + 75,
```

y la dinámica de las colas, con variables duales $\nu_1$, $\nu_2$ y $\nu_G$. Aquí $x_{jt} = \sum_k x_{jkt}$, $q(j)$ es la cola que atiende la campaña $j$ y $\kappa_q$, la parte máxima de esa cola a la que se puede llegar en un día. Con los parámetros del caso, $\kappa_q$ no llega a limitar. Las campañas de captación tienen un alcance máximo diario en lugar de un porcentaje de la cola. El último límite impide subidas bruscas. Solo se aplica al plan diario, así que juega en su contra. El plan fija también hasta qué tramo puja cada campaña, igual que un objetivo de rentabilidad. El problema se resuelve con HiGHS en unas décimas de segundo.

### A qué campaña dar más dinero

Las variables duales convierten el óptimo en una regla. Un tramo merece dinero solo si lo que devuelve cada euro supera el mínimo que impone el presupuesto:

```math
\frac{m_j\, p_j \rho_t + s_j\,\nu_2 - (1-v_j)(1-\theta_q)\,\nu_q}{c_j\,\tau_k}\ \ge\ 1+\mu .
```

El numerador suma la reserva inmediata y el valor de quien pasa a comparar, y resta el valor de la persona que sale de la cola. Con la demanda media y 300.000 €, el mínimo es 2,36 € por euro. En negrita, los tramos que lo alcanzan si hay gente en su cola. El día 10 la de comparar está vacía, así que Marca todavía no gasta:

| Campaña | Valle (día 10), tramo 1 | tramo 2 | Pico (día 62), tramo 1 | tramo 2 | tramo 3 |
| --- | --- | --- | --- | --- | --- |
| Marca | **4,18** | **2,46** | **5,57** | **3,28** | 1,86 |
| Metabuscadores | 2,24 | 1,32 | **2,83** | 1,66 | 0,94 |
| Buscadores | 2,00 | 1,18 | **2,54** | 1,50 | 0,85 |
| Remarketing | 1,71 | 1,01 | 2,29 | 1,34 | 0,76 |
| Vídeo | 0,00 | 0,00 | 0,25 | 0,14 | 0,08 |
| Redes | 0,00 | 0,00 | 0,23 | 0,13 | 0,08 |

- **Marca es la más rentable y la primera que se satura.** Admite dos tramos, y el tercero ya no compensa. Además, sin Buscadores ni Metabuscadores su cola se vacía: el término $s_j \nu_2$ atribuye a cada campaña el valor de las personas que envía a la siguiente. Que la cola se vacíe es consecuencia de cómo está construido el modelo, que no incluye a quien ya conocía el hotel ([límites](#7-límites)). Mirar solo el último clic llevaría a recortar lo que la alimenta.
- **Con estos supuestos, Buscadores y Metabuscadores solo compensan alrededor del pico.** Con la demanda media, el plan diario da dinero a Metabuscadores 60 días y a Buscadores, 36. El resto del tiempo el dinero vale más guardado. Por eso importa saber cuándo llega.
- **Vídeo y redes no compensan.** Una persona interesada más vale 28 céntimos en el pico, y conseguirla cuesta bastante más: 80 céntimos o más en vídeo.

Cuando una campaña de captación no se usa, su precio sombra $\nu_G$ no es único y el algoritmo puede devolver cualquiera de los válidos. Por eso se calcula hacia atrás a partir de $\nu_1$, que es el valor de la persona cuando empieza a buscar.

### Qué cambia al contar la comisión

El mismo cálculo, con 300.000 € y distintas comisiones del intermediario:

| Comisión | Campañas | Buscadores | Metabuscadores | Marca |
| --- | --- | --- | --- | --- |
| 0 % | Buscadores | 100 % | 0 % | 0 % |
| 10 % | Las tres | 62 % | 25 % | 13 % |
| 15 % | Las tres | 54 % | 32 % | 13 % |
| 18 % | Las tres | 49 % | 37 % | 14 % |
| 25 % | Las tres | 47 % | 39 % | 15 % |

Las filas pueden no sumar 100 % por el redondeo.

La fila del 0 % es también lo que haría quien solo contara las reservas nuevas. Si la comisión real es del 18 %, ese plan deja 316.000 € en lugar de 462.000 €, un 32 % menos, con la demanda media y descontado el coste fijo de cada campaña.

### Cuánto depende el reparto de los supuestos

Mucho. El mejor reparto de 300.000 € si cambia un solo supuesto ([`resultados/reparto.json`](resultados/reparto.json)):

| Supuesto | Buscadores | Metabuscadores | Marca | Remarketing |
| --- | --- | --- | --- | --- |
| Supuestos de partida | 49 % | 37 % | 14 % | 0 % |
| Metabuscadores convierte al 2 % | 0 % | 88 % | 12 % | 0 % |
| El clic de Buscadores cuesta 2 € | 0 % | 80 % | 14 % | 6 % |
| Buscadores: 35 % nuevas y 50 % de intermediario | 36 % | 50 % | 15 % | 0 % |
| Metabuscadores: 15 % nuevas y 75 % de intermediario | 63 % | 23 % | 14 % | 0 % |
| Margen del 70 % | 56 % | 31 % | 13 % | 0 % |

**El reparto exacto no es una recomendación para un hotel real.** En la práctica, un comparador puede convertir más que una búsqueda genérica, porque quien hace clic ya ha visto el precio y las fechas. Lo que se puede reutilizar es el método, después de medir estos datos.

## 3. Cuántas campañas activar

Cada campaña activa cuesta 5.000 € fijos por temporada en creatividades y gestión. Son $2^6 - 1 = 63$ combinaciones, así que se resuelven todas para cada presupuesto, con la demanda media. Es una decisión previa a la temporada: el plan diario no la revisa.

![Número de campañas y reparto óptimo según el presupuesto](figuras/estrategias.png)

| Presupuesto | Campañas | Ventaja sobre la siguiente mejor cantidad |
| --- | --- | --- |
| 25.000 € | Metabuscadores y Marca | 1.260 € |
| 100.000 € | Metabuscadores y Marca | 4.998 € |
| 150.000 € | Metabuscadores, Marca y Buscadores | 1.797 € |
| 300.000 € | Metabuscadores, Marca y Buscadores | 4.904 € |
| 450.000 € | Metabuscadores, Marca y Buscadores | 625 € |
| 600.000 € | Las tres y Remarketing | 5.000 € |
| 900.000 € | Las tres y Remarketing | 4.868 € |

El orden de entrada es más fiable que los puntos de corte, que dependen del coste fijo supuesto. Con 450.000 €, tres y cuatro campañas casi empatan. Una ventaja cercana a 5.000 € indica que la campaña siguiente no aporta casi nada y solo suma su coste fijo. La captación no entra con ningún presupuesto probado, hasta 900.000 €. Los repartos de esta sección salen del plan por semanas. El plan diario de la sección 2 da valores parecidos, no idénticos.

Las comparaciones de la primera sección no descuentan los costes fijos, porque son iguales para todas las formas de decidir.

## 4. El aprendizaje

El sistema mide cada día cuánta gente busca, con un error del 12 %. Conoce además a cuántas personas ha atendido y cuántas están comparando, como en una analítica propia. Un filtro de partículas mantiene 1.500 hipótesis sobre $(\delta, a, \varepsilon_t, N_{1t})$ y cada día:

1. **Predice** con la dinámica de la cola, sabiendo a cuántas personas se atendió ayer.
2. **Pesa** cada hipótesis según lo bien que explica la medición, $w_i \propto \phi\left(\frac{\ln y_t - \ln N_{1t}^{(i)} + s^2/2}{s}\right)$.
3. **Remuestrea**, con el suavizado de Liu y West para que $\delta$ y $a$ no se queden sin hipótesis.
4. **Vuelve a planificar** desde hoy hasta el final con la previsión media y el dinero que queda (control predictivo).

En la figura del principio, el sistema duda durante el valle, porque todas las temporadas se parecen hasta que empieza la subida.

**Qué añade a lo que ya hacen las plataformas.** Es una capa de planificación que iría por encima de la puja automática, y no un sustituto:

| Herramienta | Qué resuelve | Qué queda fuera |
| --- | --- | --- |
| Puja automática y Performance Max para objetivos de viaje | Cuánto pagar por cada clic con un objetivo dado | Qué objetivo corresponde al dinero que queda de temporada |
| [Presupuestos compartidos](https://support.google.com/google-ads/answer/10487241?hl=en) | Mover dinero entre campañas durante el día | Cuánto reservar para las semanas siguientes |
| [Presupuestos totales](https://support.google.com/google-ads/answer/10486938?hl=en) | Repartir el gasto de una campaña entre 3 y 90 días | El reparto entre campañas y las temporadas más largas |
| [Ajustes de estacionalidad](https://support.google.com/google-ads/answer/10369906?hl=en) | Avisar de cambios de conversión en eventos de pocos días | Cambios en la fecha y el volumen de una temporada |
| Marketing Mix Modeling | Estimar cuánto aporta cada canal | Corregir el plan cada día. Serviría para calcular los parámetros de este modelo |

Planificar con horizonte móvil tiene precedentes. [Pathak et al.](https://arxiv.org/html/2604.27186v1) encuentran ventaja cuando la rentabilidad cambia lo suficiente y de forma predecible, y ninguna cuando es estable. Aquí se ve algo parecido: la ventaja se reduce mucho si se reserva igual todo el año.

## 5. Comprobaciones

[`test_cola.py`](test_cola.py) contrasta el código con resultados conocidos:

| Comprobación | Referencia |
| --- | --- |
| Sin anuncios, la cola tiene media $\lambda/\theta$ y distribución de Poisson | Ley de Little y cola $M/M/\infty$ |
| El retraso de la cola coincide con la fórmula | Respuesta en frecuencia |
| $\mu$ y $\nu_1$ coinciden con el cambio al añadir 500 € o una persona | Dualidad |
| El beneficio es cóncavo en el presupuesto | Programación lineal |
| La media de 60 simulaciones se ajusta al modelo fluido (error menor del 3 %) | Aproximación fluida |
| El desfase real cae en la banda del 90 % en 168 de 200 temporadas (84 %): el filtro se muestra algo más seguro de lo debido | Calibración |
| El valor de una persona captada coincide con el cambio de beneficio al añadir 1.000 | Dualidad |
| Una reserva de Marca vale 72,9 € | Cálculo a mano |

## 6. Cuándo funciona y cuándo no

Lo que añade aprender y decidir a diario frente a las dos alternativas serias, con 24 temporadas por caso. En los casos marcados como error, el mercado cambia y quien decide sigue creyendo los supuestos de partida.

![Lo que añade aprender a diario en cada caso](figuras/sensibilidad.png)

| Caso | Frente al histórico reajustado | Frente a la regla |
| --- | --- | --- |
| Supuestos de partida | +28.920 ± 11.705 € (+6,1 %) | +16.495 ± 9.856 € (+3,4 %) |
| La fecha no cambia de un año a otro | +11.410 ± 2.651 € (+2,3 %) | +7.509 ± 3.645 € (+1,5 %) |
| La fecha varía ± 5 días | +14.210 ± 4.459 € (+2,9 %) | +6.328 ± 4.125 € (+1,3 %) |
| La fecha varía ± 15 días | +49.232 ± 19.600 € (+10,8 %) | +29.294 ± 15.686 € (+6,2 %) |
| Pico corto, de una semana | +35.524 ± 8.325 € (+11,7 %) | +8.670 ± 5.473 € (+2,6 %) |
| Temporada menos marcada | +20.073 ± 7.616 € (+4,8 %) | +8.383 ± 6.786 € (+1,9 %) |
| Presupuesto de 150.000 € | +17.377 ± 6.381 € (+6,8 %) | +9.907 ± 5.060 € (+3,7 %) |
| Presupuesto de 450.000 € | +38.466 ± 15.862 € (+6,1 %) | +20.535 ± 14.039 € (+3,1 %) |
| La mitad de reservas nuevas de lo supuesto | +19.437 ± 7.491 € (+7,6 %) | +9.326 ± 5.318 € (+3,5 %) |
| Error: la gente abandona antes de lo que se cree | +8.024 ± 16.723 € (+1,8 %) | −914 ± 13.331 € (−0,2 %) |
| Error: en el pico no se reserva más | +7.093 ± 4.093 € (+2,4 %) | +3.792 ± 5.660 € (+1,2 %) |
| Error: el pico dura la mitad | −39.742 ± 17.390 € (−11,0 %) | −33.960 ± 16.486 € (−9,5 %) |

- **Cuanto más varía la fecha, más aporta aprender** frente al calendario de otros años: del 2,3 % si no cambia al 10,8 % si varía ± 15 días. Frente a la regla pasa del 1,5 al 6,2 %.
- **Con un pico de una semana, lo que ayuda frente a la regla es decidir a diario.** Aprender y decidir cada semana queda 2.473 € por debajo de ella, una diferencia que no es clara.
- **Con una temporada menos marcada, la ventaja baja** al 4,8 % frente al histórico reajustado y al 1,9 % frente a la regla.
- **Equivocarse en la forma de la temporada sale caro.** Si el pico dura la mitad de lo que el modelo cree, aprender pierde 39.742 € (−11,0 %) frente al histórico reajustado y 33.960 € (−9,5 %) frente a la regla. El filtro busca una fecha y una fuerza que expliquen lo que ve, y con la forma equivocada las encuentra mal.
- **Con otros errores, la ventaja frente a la regla desaparece.** Si el abandono está mal estimado o en el pico no se reserva más, el intervalo incluye el cero.
- **Las reservas nuevas cambian más el beneficio que el orden.** Si fueran la mitad de lo supuesto, el beneficio bajaría un 45 %, pero aprender seguiría ganando.

Antes de usar un sistema así habría que estimar la forma de la temporada con varios años, vigilar si las mediciones se salen de la banda prevista y volver a la regla semanal si ocurre.

Hay otro caso en el que no aporta nada. En las simulaciones del gráfico interactivo, con una temporada floja que llega en fecha, aprender y el histórico reajustado empatan ([`resultados/malla.json`](resultados/malla.json)).

## 7. Límites

- **El modelo sabe mucho de su mercado.** Conoce el abandono, las tasas y los costes, y la distribución de fechas posibles. La ganancia es la de un caso favorable, y la sección 6 prueba qué ocurre cuando se equivoca.
- **El modelo conoce la forma de la temporada.** Lo que aprende es cuándo llega y con qué fuerza. Con datos reales habría que estimar la forma con varios años.
- **Los hoteles no se llenan.** El modelo supone que siempre quedan habitaciones y que el precio no cambia. Cerca del lleno, una reserva nueva desplaza a otra y vale menos, así que habría que conectar el plan con la ocupación prevista y con la gestión de precios.
- **No hay cancelaciones.** Cambiarían el valor de cada campaña, y no por igual: en Europa se cancela bastante más en Booking.com que en la web del hotel ([D-EDGE](https://www.d-edge.com/wp-content/uploads/2024/04/Hotel-Distribution-Report-2024-EN.pdf)). Traer a la web a quien reservaría allí valdría algo más de lo que se calcula aquí.
- **La demanda propia de la marca no se cuenta.** Hay clientes que repiten y otros que descubren el hotel en un intermediario y [después reservan en su web](https://business.cornell.edu/news/2017/04/14/online-travel-sites-still-important-hotel/). El modelo solo envía a Marca a quien pasó antes por otra campaña, así que exagera cuánto depende de ellas.
- **La web tiene el mismo precio que los intermediarios.** Si fuera más cara, Metabuscadores rendiría mucho menos.
- **Metabuscadores se paga por clic.** Algunos comparadores también cobran por comisión.
- **La reserva directa no tiene otros costes.** Faltan el cobro y los programas de fidelización.
- **La competencia no reacciona.** Tampoco los intermediarios, que podrían pujar más por el nombre de la cadena. El encarecimiento del clic solo aparece descontado en el aumento de la conversión.
- **La parte de reservas nuevas y de intermediarios es supuesta.** Medirla exige experimentos. Las conversiones atribuidas por la plataforma no bastan.
- **Vídeo y redes solo generan demanda a corto plazo.** No se cuenta su efecto en la marca a largo plazo.
- **El presupuesto es de una temporada.** Lo que no se gasta no pasa a la siguiente.

## 8. Reproducir

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export OMP_NUM_THREADS=1             # un hilo por proceso
python experimentos.py principal     # media hora larga con 4 núcleos
python experimentos.py estrategias
python experimentos.py comision
python experimentos.py reparto
python experimentos.py corte
python experimentos.py sensibilidad  # otra media hora larga
python experimentos.py malla         # unos 20 minutos; genera los datos de la web
python figuras.py
pytest -q
```

| Archivo | Contenido |
| --- | --- |
| [`mercado.py`](mercado.py) | La demanda y la simulación de la red de colas |
| [`plan.py`](plan.py) | El programa lineal y sus variables duales |
| [`aprendizaje.py`](aprendizaje.py) | El filtro de partículas |
| [`politicas.py`](politicas.py) | Las formas de decidir que se comparan |
| [`experimentos.py`](experimentos.py) | Las simulaciones y sus intervalos |

## Referencias

- Teoría de colas y simulación: apuntes de la asignatura del Grado en Estadística Empresarial de la Universidad Miguel Hernández de Elche.
- Liu, J. y West, M. (2001). *Combined parameter and state estimation in simulation-based filtering*.
- Pathak, N. et al. (2026). [*Learning to Spend: Model Predictive Control for Budgeting under Non-Stationary Returns*](https://arxiv.org/html/2604.27186v1).
- Chen, H., Chen, Y.-J., Park, S.-H. y Shin, D. (2025). [*Multichannel Advertising: Budget Allocation in the Presence of Spillover and Carryover Effects*](https://pubsonline.informs.org/doi/fpi/10.1287/msom.2023.0293), *Manufacturing & Service Operations Management*, 27(3), 862-880.
