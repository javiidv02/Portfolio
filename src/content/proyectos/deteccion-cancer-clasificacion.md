---
titulo: "¿Benigno o maligno? Modelos para apoyar el diagnóstico de cáncer"
resumen: "Comparamos cuatro técnicas de clasificación para distinguir tumores benignos de malignos a partir de medidas clínicas."
fecha: 2023-06-10
etiquetas: ["R", "Machine learning", "Clasificación"]
ficha:
  - { k: "Datos", v: "Breast Cancer Wisconsin (Diagnostic): 569 tumores, 30 variables" }
  - { k: "Problema", v: "Clasificación binaria benigno / maligno (357 / 212)" }
  - { k: "Modelos", v: "kNN, SVM (lineal, polinomial, radial), árbol, bosque aleatorio" }
  - { k: "Validación", v: "Retención 75/25 y validación cruzada" }
  - { k: "Ganador", v: "Bosque aleatorio, mtry = 5: 96,5 % de acierto medio" }
  - { k: "Herramientas", v: "R (class, e1071, tree, randomForest) · reproducción en Python (scikit-learn)" }
visual: "cancer"
borrador: false
---

## La idea

Trabajo en equipo de la carrera, junto a Carlos Maciá, Raúl Fuster y Alejandro Nohales. Partimos de una base de datos con medidas de tumores (tamaño, textura, perímetro, suavidad…) y del diagnóstico final de cada uno. La pregunta era sencilla de plantear: con esas medidas, ¿qué método acierta mejor si un tumor es benigno o maligno?

## Qué hicimos

Probamos cuatro técnicas muy conocidas: vecinos más cercanos (kNN), máquinas de vectores soporte (SVM), árboles de clasificación y bosques aleatorios. Para que la comparación fuera justa, cada modelo se evaluó con datos que no había visto durante el entrenamiento, de dos formas distintas: separando una parte de los datos al azar y con validación cruzada. Todo quedó en una función de R que permite elegir el método y la forma de validarlo.

## Detalle técnico

- **Datos.** Breast Cancer Wisconsin (Diagnostic): 569 tumores (357 benignos y 212 malignos) y 30 variables del núcleo celular. Son la media, el error estándar y el «peor» valor de radio, textura, perímetro, área, suavidad, compacidad, concavidad, puntos cóncavos, simetría y dimensión fractal. Se eliminaron el identificador y una columna vacía, y el diagnóstico se pasó a factor.
- **Modelos e hiperparámetros.** kNN con K ∈ {3, 5, 7, 9, 11}. SVM con coste C = 1000 (penaliza mucho los errores, que aquí son caros) y kernels lineal, polinomial de grado 3 y radial con γ = 1. Árbol de clasificación y bosque aleatorio con `mtry = 5`, elegido a partir de la caída del índice de Gini: las cinco primeras variables concentran casi todo el poder predictivo.
- **Validación.** Retención aleatoria 75/25 y validación cruzada de 3 particiones. En la retención hubo empate a 96,5 % entre kNN, SVM lineal, SVM polinomial y bosque aleatorio. La validación cruzada lo deshizo: el bosque aleatorio obtuvo un 96,48 % de acierto medio.
- **Reproducción en Python.** Repetí el modelo ganador con scikit-learn (500 árboles, `max_features = 5`, validación cruzada estratificada de 10 particiones) para obtener la matriz de confusión, la curva ROC y las métricas de arriba. Detecta 197 de los 212 malignos (sensibilidad 92,9 %) y solo da 8 falsas alarmas (especificidad 97,8 %), con un AUC de 0,990. En un cribado, los 15 falsos negativos son el error que más importa. Bajar el umbral de decisión los reduciría a cambio de más falsas alarmas.

## Qué descubrimos

Los **bosques aleatorios** fueron los que menos se equivocaron con los dos sistemas de validación. El peor resultado fue para una de las configuraciones de SVM, que solo acertó alrededor del 60 % de las veces. Con el mejor modelo hicimos además una prueba con cinco pacientes nuevos. La lección que me llevé: el modelo más sofisticado no siempre gana, y la forma de evaluarlo importa tanto como el propio modelo.
