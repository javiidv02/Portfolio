# Un presupuesto que se anticipa a la demanda

Una cadena hotelera reparte por semanas el presupuesto con el que anuncia su verano, copiando los picos del año anterior. Si la gente reserva antes o después, el dinero llega a destiempo. Además, no todas las reservas directas valen lo mismo: unas llenan una habitación que se habría quedado vacía y otras solo ahorran la comisión de un intermediario como Booking o Expedia. Este caso trata **el mercado como una red de colas**: las personas llegan, buscan durante unos días y se marchan si nadie las atiende. Las campañas activas son los puntos de atención y el presupuesto es su capacidad. Con ese modelo, un programa lineal decide **a qué campañas dar más dinero, a cuáles no y cuándo**, y un filtro bayesiano aprende cada día si el empuje estacional viene antes o después de lo previsto.

La pregunta de fondo es cuánto aporta anticiparse frente a alternativas más sencillas.

> **Datos simulados.** La cadena hotelera, sus campañas y todos los parámetros de [`config.json`](config.json) son inventados. Solo se han elegido con dos referencias públicas, que están en la [sección 1](#1-el-mercado-como-una-red-de-colas). El caso muestra un método y no el resultado de ninguna empresa.

La versión sencilla, con un gráfico interactivo, está en [mi web](https://mi-portfolio-neon-chi.vercel.app/portfolio/presupuesto-que-se-anticipa).

![Una temporada en la que el empuje se adelanta](figuras/temporada.png)

## Resultado

Cadena de hoteles de playa, campaña de reservas de verano de 119 días, 300.000 € de presupuesto y 64 temporadas simuladas por escenario. Todas las formas de decidir tienen el mismo dinero y se enfrentan a los mismos mercados.

**Si en el pico se reserva más** (un 40 % más por clic, el supuesto de partida):

| Forma de decidir | Beneficio medio | Frente al plan fijo | Percentil 10 | Diferencia con aprender y decidir a diario (IC 95 %) |
| --- | --- | --- | --- | --- |
| Plan fijo con el histórico | 428.028 € |  | 332.239 € | −75.216 ± 14.044 € |
| Histórico, reajustado cada semana | 474.136 € | +10,8 % | 397.838 € | −29.108 ± 7.531 € |
| Regla que sigue a la demanda, sin previsión | 460.024 € | +7,5 % | 314.330 € | −43.220 ± 12.476 € |
| Aprender a diario, decidir cada semana | 495.579 € | +15,8 % | 417.271 € | −7.664 ± 952 € |
| **Aprender y decidir a diario** | 503.244 € | +17,6 % | 423.968 € |  |
| Con la demanda conocida (techo) | 510.125 € | +19,2 % | 431.265 € | +6.881 ± 1.331 € |

**Si se reserva igual todo el año:**

| Forma de decidir | Beneficio medio | Frente al plan fijo | Percentil 10 | Diferencia con aprender y decidir a diario (IC 95 %) |
| --- | --- | --- | --- | --- |
| Plan fijo con el histórico | 284.732 € |  | 253.553 € | −35.024 ± 4.968 € |
| Histórico, reajustado cada semana | 309.665 € | +8,8 % | 296.196 € | −10.092 ± 3.054 € |
| Regla que sigue a la demanda, sin previsión | 312.321 € | +9,7 % | 308.860 € | −7.435 ± 816 € |
| Aprender a diario, decidir cada semana | 316.502 € | +11,2 % | 309.678 € | −3.254 ± 385 € |
| **Aprender y decidir a diario** | 319.756 € | +12,3 % | 313.628 € |  |
| Con la demanda conocida (techo) | 322.089 € | +13,1 % | 314.182 € | +2.333 ± 710 € |

![Comparación de las formas de decidir](figuras/politicas.png)

Las dos alternativas serias son estas:

- **Histórico reajustado.** Cada semana reparte de nuevo el dinero que queda con la forma de la temporada de otros años y las búsquedas que mide ese día.
- **Regla sin previsión.** Fija el retorno mínimo por euro del plan inicial y compra todo lo que lo supera, así que el gasto sube y baja con las búsquedas. Solo Buscadores lleva un tope diario, según el calendario habitual. Conoce la tasa de reserva de cada día, como haría la puja automática.

Conclusiones:

1. **El plan fijo es el peor en los dos escenarios.** Reajustarlo cada semana, sin ningún modelo nuevo, ya añade 46.108 € (+10,8 %).
2. **Anticiparse compensa más cuando el dinero vale más unos días que otros.** Con más reservas por clic en el pico, aprender añade 29.108 € al histórico reajustado (+6,1 %). Hay que decidir cuánto guardar, y para eso hay que saber cuándo llega el pico y cómo será.
3. **Frente a la regla añade 43.220 € (+9,4 %), con un matiz.** La regla exige siempre el mismo retorno y en las temporadas flojas deja dinero sin gastar: usa 266.128 € de media, de 300.000 €. Una regla que fuera relajando esa exigencia quedaría más cerca.
4. **Si el dinero vale lo mismo todo el año, la mejora es pequeña.** Aprender añade 7.435 € a la regla (+2,4 %) y 10.092 € al histórico reajustado (+3,3 %). Tendría que cubrir lo que cuesta mantener el sistema.
5. **Decidir a diario en lugar de cada semana añade entre 3.254 y 7.664 € (+1,0 y +1,5 %).** Es una mejora clara, pero menor que la de aprender.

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

$$\lambda_t = \lambda_0\, w_{t \bmod 7}\left(1 + A e^{a}\, f(t-\delta)\right) e^{\varepsilon_t}, \qquad \delta \sim N(0, 10^2),\quad a \sim N(0, 0{,}25^2),$$

donde $f$ es una campana asimétrica: sube en unos 11 días y baja en unos 20.

**Cuánto vale una reserva directa.** Depende de lo que habría hecho el cliente sin el anuncio:

- **No habría reservado en la cadena.** La reserva deja su margen, $g$ por euro.
- **Habría reservado en un intermediario.** El hotel ya tenía a ese cliente y solo se ahorra la comisión, $\gamma$ por euro.
- **Habría reservado igual en la web del hotel.** El anuncio no aporta nada.

Con importe medio $R$ y proporciones $\iota_j$ y $\omega_j$ para los dos primeros casos, una reserva de la campaña $j$ vale

$$m_j = R\,(\iota_j\, g + \omega_j\, \gamma).$$

| Campaña | Reserva nueva $\iota_j$ | Vendría de un intermediario $\omega_j$ | Habría reservado igual | Valor $m_j$ |
| --- | --- | --- | --- | --- |
| Buscadores | 55 % | 35 % | 10 % | 186,3 € |
| Metabuscadores | 30 % | 60 % | 10 % | 145,8 € |
| Remarketing | 20 % | 35 % | 45 % | 91,8 € |
| Marca | 5 % | 55 % | 40 % | 72,9 € |

Se supone una estancia de $R$ = 600 € (cuatro noches a 150 €), un margen $g$ del 45 % y una comisión $\gamma$ del 18 %. Como referencia, los hoteles españoles facturaron de media [166,9 € por habitación ocupada en agosto de 2026](https://ine.es/dyngs/Prensa/CTH0826.htm), y un consultor del sector sitúa las comisiones [entre el 15 y el 25 %](https://www.hotel-online.com/news/what-otas-actually-cost-in-2026).

Las proporciones son supuestos, y son el dato más delicado del caso. En el conocido [experimento de eBay](https://www.nber.org/papers/w20171), los anuncios de marca no tuvieron un beneficio medible a corto plazo. En un hotel la duda es otra: quien busca su nombre puede acabar en el anuncio de un intermediario. Para medirlo habría que apagar la campaña en algunas zonas y comparar las reservas totales, también las de los intermediarios.

**Dinámica.** Si $x_{jt}$ son las personas atendidas por la estrategia $j$, $v_j$ la proporción que sigue en la misma cola y $s_j$ la que pasa a comparar,

$$N_{1,t+1} = (1-\theta_1)\Big(N_{1t} - \sum_{j \in S_1} (1-v_j)\,x_{jt}\Big) + \lambda_{t+1} + \sum_{c} \frac{G_{ct}}{r_c},$$

$$N_{2,t+1} = (1-\theta_2)\Big(N_{2t} - \sum_{j \in S_2} (1-v_j)\,x_{jt}\Big) + \sum_{j\in S_1} s_j\, x_{jt}.$$

$G_{ct}$ son las personas a las que ha llegado la captación $c$ y cuyo interés todavía no ha aflorado. Lo hace con un retraso medio de $r_c$ días: 7 en vídeo y 3 en redes.

**La cola va por detrás de las llegadas.** Si cada día sigue en ella una proporción $r$ y la demanda oscila con frecuencia $\omega$, el retraso es

$$\text{retraso} = \frac{\arg\left(e^{i\omega} - r\right)}{\omega} - 1 \;\approx\; \frac{r}{1-r}\ \text{días},$$

unos 3 días con los parámetros del caso y sin anuncios. Las campañas de búsqueda deben seguir a la cola, y no a las llegadas. Las de captación deben adelantarse, porque su efecto tarda.

**La gente reserva más en el pico.** Al principio muchos solo miran; cuando se acerca el verano, se deciden. La tasa de reserva de cada campaña se multiplica por $\rho_t$, que vale 1 en el valle y 1,4 en un pico normal. Se puede leer como el aumento de la conversión una vez descontado lo que sube el clic. Este supuesto decide el resultado, así que todo se calcula también con $\rho_t = 1$.

## 2. La decisión: un programa lineal

Cada campaña tiene tres tramos de coste, $c_j\tau_k$ con $\tau = (1;\ 1{,}7;\ 3)$, y cada tramo alcanza como mucho a una parte $\alpha_{jk}$ de la cola. Llegar a la gente fácil es barato e insistir para llegar a todos es caro. Con valor por reserva $m_j$, tasa de reserva $p_j$ y presupuesto restante $B$,

$$\max_{x,\,b \ge 0}\ \sum_{t,j,k} \left(m_j\, p_j \rho_t - c_j \tau_k\right) x_{jkt}$$

$$\text{sujeto a}\quad \sum_k c_j\tau_k\, x_{jkt} \le b_{jt},\qquad \sum_{j,t} b_{jt} \le B \quad [\mu],$$

$$x_{jkt} \le \alpha_{jk} N_{q(j),t},\qquad \sum_{j\in S_q,k} x_{jkt} \le \kappa_q N_{qt},\qquad b_{j,t+1} \le 1{,}25\, b_{jt} + 75,$$

y la dinámica de las colas, con variables duales $\nu_1$, $\nu_2$ y $\nu_G$. Las campañas de captación tienen un alcance máximo diario en lugar de un porcentaje de la cola. El último límite impide subidas bruscas. Solo se aplica al plan diario, así que juega en su contra. El plan fija también hasta qué tramo puja cada campaña, igual que un objetivo de rentabilidad. El problema se resuelve con HiGHS en unas décimas de segundo.

### A qué campaña dar más dinero

Las variables duales convierten el óptimo en una regla. Un tramo merece dinero solo si lo que devuelve cada euro supera el mínimo que impone el presupuesto:

$$\frac{m_j\, p_j \rho_t + s_j\,\nu_2 - (1-v_j)(1-\theta_q)\,\nu_q}{c_j\,\tau_k}\ \ge\ 1+\mu .$$

El numerador suma la reserva inmediata y el valor de quien pasa a comparar, y resta el valor de la persona que sale de la cola. Con la demanda media y 300.000 €, el mínimo es 2,36 € por euro. En negrita, los tramos que lo alcanzan:

| Campaña | Valle (día 10), tramo 1 | tramo 2 | Pico (día 62), tramo 1 | tramo 2 | tramo 3 |
| --- | --- | --- | --- | --- | --- |
| Marca | **4,18** | **2,46** | **5,57** | **3,28** | 1,86 |
| Metabuscadores | 2,24 | 1,32 | **2,83** | 1,66 | 0,94 |
| Buscadores | 2,00 | 1,18 | **2,54** | 1,50 | 0,85 |
| Remarketing | 1,71 | 1,01 | 2,29 | 1,34 | 0,76 |
| Vídeo | 0,00 | 0,00 | 0,25 | 0,14 | 0,08 |
| Redes | 0,00 | 0,00 | 0,23 | 0,13 | 0,08 |

- **Marca es la más rentable y la primera que se satura.** Admite dos tramos, y el tercero ya no compensa. Además, sin Buscadores ni Metabuscadores su cola se vacía: el término $s_j\,\nu_2$ atribuye a cada campaña el valor de las personas que envía a la siguiente. Mirar solo el último clic llevaría a recortar lo que la alimenta.
- **Buscadores y Metabuscadores solo compensan alrededor del pico.** Con la demanda media, Metabuscadores recibe dinero 60 días y Buscadores, 36. El resto del tiempo el dinero vale más guardado. Por eso importa saber cuándo llega.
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

La primera fila es también lo que haría quien solo contara las reservas nuevas. Si la comisión real es del 18 %, ese plan deja 316.000 € en lugar de 462.000 €, un 32 % menos, con la demanda media y descontado el coste fijo de cada campaña.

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

El orden de entrada es más fiable que los puntos de corte, que dependen del coste fijo supuesto. Con 450.000 €, tres y cuatro campañas casi empatan. Una ventaja cercana a 5.000 € indica que la campaña siguiente no aporta casi nada y solo suma su coste fijo. La captación no entra con ningún presupuesto probado.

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

Planificar con horizonte móvil tiene precedentes. [Pathak et al.](https://arxiv.org/html/2604.27186v1) encuentran ventaja cuando la rentabilidad cambia de forma predecible, y ninguna cuando es estable. Es lo mismo que se ve aquí al comparar los dos escenarios.

## 5. Comprobaciones

[`test_cola.py`](test_cola.py) contrasta el código con resultados conocidos:

| Comprobación | Referencia |
| --- | --- |
| Sin anuncios, la cola tiene media $\lambda/\theta$ y distribución de Poisson | Ley de Little y cola $M/M/\infty$ |
| El retraso de la cola coincide con la fórmula | Respuesta en frecuencia |
| $\mu$ y $\nu_1$ coinciden con el cambio al añadir 500 € o una persona | Dualidad |
| El beneficio es cóncavo en el presupuesto | Programación lineal |
| La media de 60 simulaciones se ajusta al modelo fluido (error menor del 3 %) | Aproximación fluida |
| El desfase real cae en la banda del 90 % en 51 de 60 temporadas | Calibración |
| Una reserva de Marca vale 72,9 € | Cálculo a mano |

## 6. Cuándo funciona y cuándo no

Lo que añade aprender y decidir a diario frente a las dos alternativas serias, con 24 temporadas por caso. En los casos marcados como error, el mercado cambia y ninguna forma de decidir lo sabe.

![Lo que añade aprender a diario en cada caso](figuras/sensibilidad.png)

| Caso | Frente al histórico reajustado | Frente a la regla |
| --- | --- | --- |
| Supuestos de partida | +28.920 ± 11.705 € (+6,1 %) | +46.943 ± 22.061 € (+10,3 %) |
| La fecha no cambia de un año a otro | +11.410 ± 2.651 € (+2,3 %) | +53.893 ± 27.588 € (+11,9 %) |
| La fecha varía ± 5 días | +14.210 ± 4.459 € (+2,9 %) | +51.913 ± 25.586 € (+11,5 %) |
| La fecha varía ± 15 días | +49.232 ± 19.600 € (+10,8 %) | +40.960 ± 18.587 € (+8,9 %) |
| Pico corto, de una semana | +35.524 ± 8.325 € (+11,7 %) | +10.179 ± 5.264 € (+3,1 %) |
| Presupuesto de 150.000 € | +17.377 ± 6.381 € (+6,8 %) | +25.871 ± 15.678 € (+10,4 %) |
| Presupuesto de 450.000 € | +38.466 ± 15.862 € (+6,1 %) | +30.352 ± 12.293 € (+4,7 %) |
| La mitad de reservas nuevas de lo supuesto | +19.437 ± 7.491 € (+7,6 %) | +17.162 ± 8.357 € (+6,6 %) |
| Error: la gente abandona antes de lo que se cree | +8.024 ± 16.723 € (+1,8 %) | +53.768 ± 22.146 € (+13,3 %) |
| Error: en el pico no se reserva más | +7.093 ± 4.093 € (+2,4 %) | +34.243 ± 18.900 € (+12,5 %) |
| Error: el pico dura la mitad | −39.742 ± 17.390 € (−11,0 %) | +63.405 ± 20.579 € (+24,5 %) |

- **Cuanto más varía la fecha, más aporta aprender** frente al calendario de otros años: del 2,3 % si no cambia al 10,8 % si varía ± 15 días.
- **Con un pico de una semana, la regla se acerca** y la ventaja baja al 3,1 %. Hay poco tiempo para aprender: cuando el sistema está seguro, el pico ya está acabando.
- **Equivocarse en la forma de la temporada sale caro.** Si el pico dura la mitad de lo que el modelo cree, aprender pierde 39.742 € (−11,0 %) frente al histórico reajustado. El filtro busca una fecha y una fuerza que expliquen lo que ve, y con la forma equivocada las encuentra mal.
- **Con el abandono mal estimado, la ventaja frente al histórico reajustado deja de ser clara**: el intervalo incluye el cero.
- **Las reservas nuevas cambian más el beneficio que el orden.** Si fueran la mitad de lo supuesto, el beneficio bajaría un 45 %, pero aprender seguiría ganando.

Antes de usar un sistema así habría que estimar la forma de la temporada con varios años, vigilar si las mediciones se salen de la banda prevista y volver al reajuste semanal si ocurre.

Hay otro caso en el que no aporta nada. En las simulaciones del gráfico interactivo, con una temporada floja que llega en fecha, las dos formas empatan ([`resultados/malla.json`](resultados/malla.json)).

## 7. Límites

- **El modelo sabe mucho de su mercado.** Conoce el abandono, las tasas y los costes, y la distribución de fechas posibles. La ganancia es la de un caso favorable, y la sección 6 prueba qué ocurre cuando se equivoca.
- **El modelo conoce la forma de la temporada.** Lo que aprende es cuándo llega y con qué fuerza. Con datos reales habría que estimar la forma con varios años.
- **Los hoteles no se llenan.** El modelo supone que siempre quedan habitaciones y que el precio no cambia. Cerca del lleno, una reserva nueva desplaza a otra y vale menos, así que habría que conectar el plan con la ocupación prevista y con la gestión de precios.
- **No hay cancelaciones.** Las reservas canceladas bajarían el valor de cada campaña.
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
- Pathak, S. et al. (2026). [*Learning to Spend: Model Predictive Control for Budgeting under Non-Stationary Returns*](https://arxiv.org/html/2604.27186v1).
- [*Multichannel Advertising: Budget Allocation in the Presence of Spillover and Carryover Effects*](https://pubsonline.informs.org/doi/fpi/10.1287/msom.2023.0293), *Manufacturing & Service Operations Management*.
