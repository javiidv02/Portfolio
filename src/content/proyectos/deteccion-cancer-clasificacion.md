---
titulo: "¿Benigno o maligno? Modelos para apoyar el diagnóstico de cáncer"
resumen: "Comparamos cuatro técnicas de clasificación para distinguir tumores benignos de malignos y saber cuál acierta más."
fecha: 2023-06-10
etiquetas: ["R", "Machine learning", "Clasificación"]
tema: "Machine Learning"
tipo: "Académico"
contexto: "Trabajo académico en equipo (2023)"
ficha:
  - { k: "Datos", v: "Breast Cancer Wisconsin (Diagnostic): 569 tumores, 30 variables" }
  - { k: "Problema", v: "Clasificación binaria benigno / maligno (357 / 212)" }
  - { k: "Modelos", v: "kNN, SVM (lineal, polinomial, radial), árbol, bosque aleatorio" }
  - { k: "Validación", v: "Retención 75/25 y validación cruzada" }
  - { k: "Mejor resultado", v: "Bosque aleatorio: 96,5 % en validación cruzada, prácticamente empatado con la SVM lineal (96,0 %)" }
  - { k: "Herramientas", v: "R (class, e1071, tree, randomForest), reproducción en Python (scikit-learn)" }
visual: "cancer"
borrador: false
---

## La idea

Trabajo en equipo de la carrera, junto a Carlos Maciá, Raúl Fuster y Alejandro Nohales. Partimos de una base de datos con medidas de tumores (tamaño, textura, perímetro, suavidad…) y del diagnóstico final de cada uno. La pregunta era sencilla de plantear: con esas medidas, ¿qué método acierta mejor si un tumor es benigno o maligno?

## Qué hicimos

Probamos cuatro técnicas muy conocidas: vecinos más cercanos (kNN), máquinas de vectores soporte (SVM), árboles de clasificación y bosques aleatorios. Para que la comparación fuera justa, cada modelo se evaluó con datos que no había visto durante el entrenamiento, de dos formas distintas: separando una parte de los datos al azar y con validación cruzada. Todo quedó en una función de R que permite elegir el método y la forma de validarlo.

## Detalle técnico

> Un bosque aleatorio combina cientos de árboles de decisión que votan; gana la clase con más votos. Cada modelo se puso a prueba con tumores que no había visto al entrenar, para saber cómo acertaría con pacientes nuevos.

- **Datos.** [Breast Cancer Wisconsin (Diagnostic)](https://doi.org/10.24432/C5DW2B), de Wolberg, Mangasarian, Street y Street (UCI Machine Learning Repository, licencia CC BY 4.0): 569 tumores (357 benignos y 212 malignos) y 30 variables del núcleo celular. Son la media, el error estándar y el «peor» valor de radio, textura, perímetro, área, suavidad, compacidad, concavidad, puntos cóncavos, simetría y dimensión fractal. Se eliminaron el identificador y una columna vacía, y el diagnóstico se pasó a factor.
- **Modelos e hiperparámetros.** kNN con $K \in \{3, 5, 7, 9, 11\}$. SVM con coste $C = 1000$ (margen blando muy estricto, que castiga con fuerza cualquier error de entrenamiento) y kernels lineal, polinomial de grado 3 y radial con $\gamma = 1$. Árbol de clasificación y bosque aleatorio con `mtry = 5`: el número de variables candidatas que se sortean en cada división del árbol. En el trabajo lo justificamos con el gráfico de importancia, pero en realidad coincide con el valor por defecto, $\lfloor \sqrt{30} \rfloor = 5$; hoy lo ajustaría por validación cruzada.
- **Validación.** Retención aleatoria 75/25 y validación cruzada de 3 particiones. En la retención hubo empate a 96,5 % entre kNN, SVM lineal, SVM polinomial y bosque aleatorio. En validación cruzada el bosque aleatorio quedó primero, con un 96,48 % de acierto medio. Con 569 casos, su ventaja de medio punto sobre la SVM lineal (95,96 %) no es concluyente: ambos modelos son prácticamente equivalentes.
- **Por qué falló la SVM radial.** Con 30 variables estandarizadas, $\gamma = 1$ hace el kernel tan local que el modelo memoriza el entrenamiento y generaliza mal (63 %). Un ajuste de $\gamma$ y $C$ por validación cruzada, de lo que hoy no prescindiría, lo habría evitado.
- **Reproducción en Python.** Repetí el modelo ganador con scikit-learn (500 árboles, `max_features = 5`, validación cruzada estratificada de 10 particiones) para obtener la matriz de confusión, la curva ROC y las métricas de arriba. Ahí la exactitud es del 96,0 %, en línea con el 96,48 % del trabajo original (cambian la partición y la implementación). Detecta 197 de los 212 malignos (sensibilidad 92,9 %) y solo da 8 falsas alarmas (especificidad 97,8 %), con un AUC de 0,990. En diagnóstico, los 15 falsos negativos son el error que más importa. Bajar el umbral de decisión los reduciría a cambio de más falsas alarmas.

## Qué descubrimos

Los **bosques aleatorios** quedaron primeros en validación cruzada, con una ventaja mínima, y empataron con otros tres modelos en la retención. El peor resultado fue para la SVM radial, que acertó un 63 %: casi lo mismo que decir «benigno» a todo, porque el 62,7 % de los tumores lo son. Con el mejor modelo hicimos además una prueba con cinco pacientes nuevos. La lección que me llevé: el modelo más sofisticado no siempre gana, y la forma de evaluarlo importa tanto como el propio modelo.

## Qué aporta a Marketing Science

Es el mismo problema que clasificar usuarios por su probabilidad de conversión o de baja: elegir métricas según el coste de cada error, no solo según la exactitud. También hay que validar fuera de muestra y no dar por ganador un modelo cuya ventaja cabe en el ruido.
