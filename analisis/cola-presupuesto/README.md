# Un presupuesto que se anticipa a la demanda

Muchas empresas reparten el presupuesto de medios por semanas, copiando los picos del año anterior. Si la temporada se adelanta o se retrasa, el dinero llega a destiempo. Este caso trata **el mercado como una red de colas**: las personas llegan, buscan durante unos días y se marchan si nadie las atiende. Las campañas activas son los puntos de atención y el presupuesto es su capacidad. Con ese modelo, un programa lineal decide **a qué campañas dar más dinero, a cuáles no y cuándo**, y un filtro bayesiano aprende cada día si el empuje estacional viene antes o después de lo previsto.

La pregunta de fondo es cuánto aporta anticiparse frente a alternativas más sencillas.

> **Datos simulados.** La tienda, sus campañas y todos los parámetros de [`config.json`](config.json) son inventados. El caso muestra un método y no el resultado de ninguna empresa.

La versión sencilla, con un gráfico interactivo, está en [mi web](https://mi-portfolio-neon-chi.vercel.app/portfolio/presupuesto-que-se-anticipa).

![Una temporada en la que el empuje se adelanta](figuras/temporada.png)

## Resultado

Tienda de climatización, temporada de 119 días, 60.000 € de presupuesto y 64 temporadas simuladas por escenario. Todas las formas de decidir tienen el mismo dinero y se enfrentan a los mismos mercados.

**Si en el pico se compra más** (un 40 % más por clic, el supuesto de partida):

| Forma de decidir | Beneficio medio | Frente al plan fijo | Percentil 10 | Diferencia con aprender y decidir a diario (IC 95 %) |
| --- | --- | --- | --- | --- |
| Plan fijo con el histórico | 83.821 € |  | 65.679 € | −14.055 ± 2.385 € |
| Histórico, reajustado cada semana | 91.953 € | +9,7 % | 75.019 € | −5.923 ± 1.515 € |
| Regla que sigue a la demanda, sin previsión | 92.377 € | +10,2 % | 63.426 € | −5.500 ± 1.575 € |
| Aprender a diario, decidir cada semana | 96.185 € | +14,8 % | 77.301 € | −1.692 ± 332 € |
| **Aprender y decidir a diario** | 97.876 € | +16,8 % | 78.348 € |  |
| Con la demanda conocida (techo) | 99.978 € | +19,3 % | 83.135 € | +2.101 ± 459 € |

**Si se compra igual todo el año:**

| Forma de decidir | Beneficio medio | Frente al plan fijo | Percentil 10 | Diferencia con aprender y decidir a diario (IC 95 %) |
| --- | --- | --- | --- | --- |
| Plan fijo con el histórico | 57.404 € |  | 51.571 € | −7.190 ± 969 € |
| Histórico, reajustado cada semana | 62.054 € | +8,1 % | 59.045 € | −2.540 ± 745 € |
| Regla que sigue a la demanda, sin previsión | 63.954 € | +11,4 % | 63.496 € | −640 ± 130 € |
| Aprender a diario, decidir cada semana | 63.705 € | +11,0 % | 62.224 € | −890 ± 93 € |
| **Aprender y decidir a diario** | 64.594 € | +12,5 % | 63.594 € |  |
| Con la demanda conocida (techo) | 64.788 € | +12,9 % | 63.601 € | +194 ± 81 € |

![Comparación de las formas de decidir](figuras/politicas.png)

Las dos alternativas serias son estas:

- **Histórico reajustado.** Cada semana reparte de nuevo el dinero que queda con la forma de la temporada de otros años y las búsquedas que mide ese día.
- **Regla sin previsión.** Fija el retorno mínimo por euro del plan inicial y compra todo lo que lo supera, así que el gasto sube y baja con las búsquedas. Solo Buscadores lleva un tope diario, según el calendario habitual. Conoce la tasa de compra de cada día, como haría la puja automática.

Conclusiones:

1. **El plan fijo es el peor en los dos escenarios.** Reajustarlo cada semana, sin ningún modelo nuevo, ya añade 8.132 € (+9,7 %).
2. **Anticiparse compensa cuando el dinero vale más unos días que otros.** Con más compra en el pico, aprender añade 5.923 € al histórico reajustado (+6,4 %) y 5.500 € a la regla (+6,0 %). Hay que decidir cuánto guardar, y para eso hay que saber cuándo llega el pico y cómo será.
3. **Si el dinero vale lo mismo todo el año, basta la regla.** Aprender solo añade 640 €, un 1 %. Es difícil que compense mantener un sistema así.
4. **Decidir a diario en lugar de cada semana añade entre 890 y 1.692 € (+1,4 y +1,8 %).** Es una mejora clara, pero menor que la de aprender.

El beneficio se calcula con la tasa de compra esperada de las personas atendidas, y no con los pedidos sorteados. Así se quita ruido a la comparación sin cambiar su media.

Los intervalos miden solo el error de simulación. Lo que cambia con los supuestos está en la [sección 6](#6-cuándo-funciona-y-cuándo-no).

## 1. El mercado como una red de colas

```mermaid
flowchart LR
  M["Mercado<br/>llegadas λ(t)"] --> N1(["Cola 1: interesados<br/>N₁"])
  C["Captación<br/>Vídeo, Redes"] -. "llegadas con retraso" .-> N1
  N1 --> S1["Servidores<br/>Buscadores, Shopping"]
  S1 -- compra --> V["Pedido"]
  S1 -- visita y compara --> N2(["Cola 2: comparando<br/>N₂"])
  S1 -- sigue buscando --> N1
  N2 --> S2["Servidores<br/>Marca, Remarketing"]
  S2 -- compra --> V
  N1 -. "abandono θ₁" .-> X["Compra en otro sitio<br/>o pierde el interés"]
  N2 -. "abandono θ₂" .-> X
```

| Teoría de colas | En una cuenta de medios |
| --- | --- |
| Tasa de llegadas $\lambda(t)$ | Personas que empiezan a buscar cada día |
| Clientes en el sistema $N(t)$ | Personas que están buscando ahora |
| Puntos de atención | Campañas activas |
| Capacidad de servicio | Presupuesto diario dividido entre el coste por clic |
| Demanda sin atender hoy | Impresiones perdidas por presupuesto o por ranking |
| Abandono $\theta$ | Quien compra en otro sitio o pierde el interés |
| Capacidad ociosa | Campaña con más presupuesto que gente a la que llegar |

Nadie hace cola para ver un anuncio, así que la espera es una abstracción: es el tiempo que una persona sigue interesada. Lo que el modelo toma de la teoría de colas es la dinámica de llegadas, servicio limitado y abandono, en su versión fluida. Google Ads publica el [porcentaje de impresiones perdidas por presupuesto y por ranking](https://support.google.com/google-ads/answer/7103314?hl=en), que mide la demanda que se deja sin atender. No equivale a clientes perdidos: quien no vio el anuncio hoy puede verlo mañana. Lo que se pierde de verdad es el abandono.

**La saturación publicitaria es otra cosa.** Aquí significa que cada clic adicional cuesta más, porque ya se ha llegado a la gente fácil. Se modela con los tramos de coste de la sección 2.

**Llegadas.** Con $\delta$ días de desfase, intensidad $A e^{a}$, efecto $w$ del día de la semana y ruido autorregresivo $\varepsilon_t$,

$$\lambda_t = \lambda_0\, w_{t \bmod 7}\left(1 + A e^{a}\, f(t-\delta)\right) e^{\varepsilon_t}, \qquad \delta \sim N(0, 10^2),\quad a \sim N(0, 0{,}25^2),$$

donde $f$ es una campana asimétrica: sube en unos 11 días y baja en unos 20.

**Solo cuentan las ventas que no habrían llegado sin anuncio.** Quien busca la marca muchas veces iba a comprar igual. En el conocido [experimento de eBay](https://www.nber.org/papers/w20171), los anuncios de marca no tuvieron un beneficio medible a corto plazo. Aquí se cuenta el 50 % de las compras de la campaña de marca, el 45 % de las de remarketing y el 90 % de las de buscadores y Shopping. Son supuestos, y en una cuenta real habría que medirlos con experimentos.

**Dinámica.** Si $x_{jt}$ son las personas atendidas por la estrategia $j$, $v_j$ la proporción que sigue en la misma cola y $s_j$ la que pasa a comparar,

$$N_{1,t+1} = (1-\theta_1)\Big(N_{1t} - \sum_{j \in S_1} (1-v_j)\,x_{jt}\Big) + \lambda_{t+1} + \sum_{c} \frac{G_{ct}}{r_c},$$

$$N_{2,t+1} = (1-\theta_2)\Big(N_{2t} - \sum_{j \in S_2} (1-v_j)\,x_{jt}\Big) + \sum_{j\in S_1} s_j\, x_{jt}.$$

$G_{ct}$ son las personas a las que ha llegado la captación $c$ y cuyo interés todavía no ha aflorado. Lo hace con un retraso medio de $r_c$ días: 7 en vídeo y 3 en redes.

**La cola va por detrás de las llegadas.** Si cada día sigue en ella una proporción $r$ y la demanda oscila con frecuencia $\omega$, el retraso es

$$\text{retraso} = \frac{\arg\left(e^{i\omega} - r\right)}{\omega} - 1 \;\approx\; \frac{r}{1-r}\ \text{días},$$

unos 3 días con los parámetros del caso y sin anuncios. Las campañas de búsqueda deben seguir a la cola, y no a las llegadas. Las de captación deben adelantarse, porque su efecto tarda.

**La gente compra más en el pico.** La tasa de compra de cada campaña se multiplica por $\rho_t$, que vale 1 en el valle y 1,4 en un pico normal. Se puede leer como el aumento de la conversión una vez descontado lo que sube el clic. Este supuesto decide el resultado, así que todo se calcula también con $\rho_t = 1$.

## 2. La decisión: un programa lineal

Cada campaña tiene tres tramos de coste, $c_j\tau_k$ con $\tau = (1;\ 1{,}7;\ 3)$, y cada tramo alcanza como mucho a una parte $\alpha_{jk}$ de la cola. Llegar a la gente fácil es barato e insistir para llegar a todos es caro. Con margen por pedido $m$, tasa de compra $p_j$, proporción $\iota_j$ de esas compras que se debe al anuncio y presupuesto restante $B$,

$$\max_{x,\,b \ge 0}\ \sum_{t,j,k} \left(m\,\iota_j p_j \rho_t - c_j \tau_k\right) x_{jkt}$$

$$\text{sujeto a}\quad \sum_k c_j\tau_k\, x_{jkt} \le b_{jt},\qquad \sum_{j,t} b_{jt} \le B \quad [\mu],$$

$$x_{jkt} \le \alpha_{jk} N_{q(j),t},\qquad \sum_{j\in S_q,k} x_{jkt} \le \kappa_q N_{qt},\qquad b_{j,t+1} \le 1{,}25\, b_{jt} + 15,$$

y la dinámica de las colas, con variables duales $\nu_1$, $\nu_2$ y $\nu_G$. Las campañas de captación tienen un alcance máximo diario en lugar de un porcentaje de la cola. El último límite impide subidas bruscas. Solo se aplica al plan diario, así que juega en su contra. El plan fija también hasta qué tramo puja cada campaña, igual que un objetivo de rentabilidad. El problema se resuelve con HiGHS en unas décimas de segundo.

### A qué campaña dar más dinero

Las variables duales convierten el óptimo en una regla. Un tramo merece dinero solo si lo que devuelve cada euro supera el mínimo que impone el presupuesto:

$$\frac{m\,\iota_j p_j \rho_t + s_j\,\nu_2 - (1-v_j)(1-\theta_q)\,\nu_q}{c_j\,\tau_k}\ \ge\ 1+\mu .$$

El numerador suma la compra inmediata y el valor de quien pasa a comparar, y resta el valor de la persona que sale de la cola. Con la demanda media y 60.000 €, el mínimo es 2,23 € por euro. En negrita, los tramos que lo alcanzan:

| Campaña | Valle (día 10), tramo 1 | tramo 2 | Pico (día 62), tramo 1 | tramo 2 | tramo 3 |
| --- | --- | --- | --- | --- | --- |
| Marca | **4,09** | **2,41** | **5,32** | **3,13** | 1,77 |
| Shopping | **2,23** | 1,31 | **2,82** | 1,66 | 0,94 |
| Buscadores | 2,04 | 1,20 | **2,61** | 1,53 | 0,87 |
| Remarketing | 1,78 | 1,05 | **2,29** | 1,35 | 0,76 |
| Vídeo | 0,39 | 0,23 | 0,32 | 0,19 | 0,11 |
| Redes | 0,00 | 0,00 | 0,29 | 0,17 | 0,10 |

- **Marca es la más rentable y la primera que se satura.** Admite dos tramos, y el tercero ya no compensa. Además, sin Buscadores ni Shopping su cola se vacía: el término $s_j\,\nu_2$ atribuye a cada campaña el valor de las personas que envía a la siguiente. Mirar solo el último clic llevaría a recortar lo que la alimenta.
- **Buscadores solo compensa en el pico.** En el valle, el dinero vale más guardado. Por eso importa saber cuándo llega.
- **Vídeo y redes no compensan.** Una persona interesada más vale 34 céntimos en el pico, y conseguirla cuesta bastante más: unos 80 céntimos en vídeo.

## 3. Cuántas campañas activar

Cada campaña activa cuesta 1.500 € fijos por temporada en creatividades y gestión. Son $2^6 - 1 = 63$ combinaciones, así que se resuelven todas para cada presupuesto, con la demanda media. Es una decisión previa a la temporada: el plan diario no la revisa.

![Número de campañas y reparto óptimo según el presupuesto](figuras/estrategias.png)

| Presupuesto | Campañas | Ventaja sobre la siguiente mejor cantidad |
| --- | --- | --- |
| 5.000 € | Shopping | 247 € |
| 10.000 € | Shopping y Marca | 1.227 € |
| 30.000 € | Shopping, Marca y Buscadores | 1.500 € |
| 60.000 € | Shopping, Marca y Buscadores | 1.240 € |
| 90.000 € | Las tres y Remarketing | 696 € |
| 180.000 € | Las tres y Remarketing | 1.150 € |

El orden de entrada es más fiable que los puntos de corte, que dependen del coste fijo supuesto. Con 90.000 €, tres y cuatro campañas casi empatan. La captación no entra con ningún presupuesto probado.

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
| Puja automática y Performance Max | Cuánto pagar por cada clic con un objetivo dado | Qué objetivo corresponde al dinero que queda de temporada |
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
| $\mu$ y $\nu_1$ coinciden con el cambio al añadir 100 € o una persona | Dualidad |
| El beneficio es cóncavo en el presupuesto | Programación lineal |
| La media de 60 simulaciones se ajusta al modelo fluido (error menor del 3 %) | Aproximación fluida |
| El desfase real cae en la banda del 90 % en 54 de 60 temporadas | Calibración |

## 6. Cuándo funciona y cuándo no

Lo que añade aprender y decidir a diario frente a las dos alternativas serias, con 24 temporadas por caso. En los casos marcados como error, el mercado cambia y ninguna forma de decidir lo sabe.

![Lo que añade aprender a diario en cada caso](figuras/sensibilidad.png)

| Caso | Frente al histórico reajustado | Frente a la regla |
| --- | --- | --- |
| Supuestos de partida | +5.495 ± 2.272 € (+6,0 %) | +5.050 ± 2.571 € (+5,5 %) |
| La fecha no cambia de un año a otro | +2.052 ± 726 € (+2,1 %) | +5.327 ± 2.647 € (+5,7 %) |
| La fecha varía ± 5 días | +2.669 ± 852 € (+2,8 %) | +5.280 ± 2.677 € (+5,7 %) |
| La fecha varía ± 15 días | +9.273 ± 3.829 € (+10,5 %) | +6.323 ± 2.832 € (+6,9 %) |
| Pico corto, de una semana | +2.815 ± 886 € (+5,0 %) | +250 ± 707 € (+0,4 %) |
| Presupuesto de 30.000 € | +3.095 ± 1.281 € (+5,9 %) | +6.777 ± 3.840 € (+14,0 %) |
| Presupuesto de 90.000 € | +7.406 ± 2.527 € (+6,3 %) | +10.034 ± 3.394 € (+8,7 %) |
| Marca: solo el 20 % de sus ventas se debe al anuncio | +4.926 ± 1.982 € (+6,5 %) | +6.923 ± 2.606 € (+9,4 %) |
| Error: la gente abandona antes de lo que se cree | +2.374 ± 2.336 € (+2,8 %) | +7.910 ± 2.724 € (+10,0 %) |
| Error: en el pico no se compra más | +1.612 ± 1.056 € (+2,7 %) | +4.114 ± 2.093 € (+7,1 %) |
| Error: el pico dura la mitad | −5.739 ± 2.370 € (−8,7 %) | +10.836 ± 2.392 € (+22,1 %) |

- **Cuanto más varía la fecha, más aporta aprender** frente al calendario de otros años. Si la fecha no cambia, queda una mejora menor, porque la fuerza de la temporada sigue siendo incierta.
- **Con un pico de una semana, la regla empata.** No da tiempo a aprender: cuando el sistema está seguro, el pico ya está acabando.
- **Equivocarse en la forma de la temporada sale caro.** Si el pico dura la mitad de lo que el modelo cree, aprender pierde 5.739 € (−8,7 %) frente al histórico reajustado. El filtro busca una fecha y una fuerza que expliquen lo que ve, y con la forma equivocada las encuentra mal.
- **Los otros errores reducen la ventaja sin invertirla**, aunque con el abandono mal estimado el intervalo casi llega a cero.

Antes de usar un sistema así habría que estimar la forma de la temporada con varios años, vigilar si las mediciones se salen de la banda prevista y volver al reajuste semanal si ocurre.

Hay otro caso en el que no gana. En las simulaciones del gráfico interactivo, con una temporada floja que llega en fecha, el histórico reajustado gana unos 1.000 € más, un 1 % ([`resultados/malla.json`](resultados/malla.json)).

## 7. Límites

- **El modelo sabe mucho de su mercado.** Conoce el abandono, las tasas y los costes, y la distribución de fechas posibles. La ganancia es la de un caso favorable, y la sección 6 prueba qué ocurre cuando se equivoca.
- **El modelo conoce la forma de la temporada.** Lo que aprende es cuándo llega y con qué fuerza. Con datos reales habría que estimar la forma con varios años.
- **La competencia no reacciona.** El encarecimiento del clic solo aparece descontado en el aumento de la conversión.
- **La parte incremental de cada campaña es supuesta.** Medirla exige experimentos. Las conversiones atribuidas por la plataforma no bastan.
- **Vídeo y redes solo generan demanda a corto plazo.** No se cuenta su efecto en la marca a largo plazo.
- **El presupuesto es de una temporada.** Lo que no se gasta no pasa a la siguiente.

## 8. Reproducir

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export OMP_NUM_THREADS=1             # un hilo por proceso
python experimentos.py principal     # unos 15 minutos con 4 núcleos
python experimentos.py estrategias
python experimentos.py corte
python experimentos.py sensibilidad  # unos 20 minutos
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
