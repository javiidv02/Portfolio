---
titulo: "¿Benigno o maligno? Modelos para apoyar el diagnóstico de cáncer"
resumen: "Comparamos cuatro técnicas de clasificación para distinguir tumores benignos de malignos a partir de medidas clínicas."
fecha: 2023-06-10
etiquetas: ["R", "Machine learning", "Clasificación"]
visual: "cancer"
borrador: false
---

## La idea

Trabajo en equipo de la carrera, junto a Carlos Maciá, Raúl Fuster y Alejandro Nohales. Partimos de una base de datos con medidas de tumores (tamaño, textura, perímetro, suavidad…) y del diagnóstico final de cada uno. La pregunta era sencilla de plantear: con esas medidas, ¿qué método acierta mejor si un tumor es benigno o maligno?

## Qué hicimos

Probamos cuatro técnicas muy conocidas: vecinos más cercanos (kNN), máquinas de vectores soporte (SVM), árboles de clasificación y bosques aleatorios. Para que la comparación fuera justa, cada modelo se evaluó con datos que no había visto durante el entrenamiento, de dos formas distintas: separando una parte de los datos al azar y con validación cruzada. Todo quedó en una función de R que permite elegir el método y la forma de validarlo.

## Qué descubrimos

Los **bosques aleatorios** fueron los que menos se equivocaron con los dos sistemas de validación. El peor resultado fue para una de las configuraciones de SVM, que solo acertó alrededor del 60 % de las veces. Con el mejor modelo hicimos además una prueba con cinco pacientes nuevos. La lección que me llevé: el modelo más sofisticado no siempre gana, y la forma de evaluarlo importa tanto como el propio modelo.
