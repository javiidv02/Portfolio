---
titulo: "TFG: ¿Cuánto se tambalea una decisión óptima si cambian los datos?"
resumen: "Mi Trabajo de Fin de Grado: medir lo estable que es la solución de un problema de optimización cuando sus condiciones varían un poco."
fecha: 2025-07-01
etiquetas: ["Optimización", "Programación lineal", "MATLAB"]
documento: "https://dspace.umh.es/server/api/core/bitstreams/7e7241f1-c61c-4d48-8f1c-339094b4c777/content"
documentoTexto: "Leer el TFG (PDF)"
ficha:
  - { k: "Área", v: "Optimización y análisis variacional" }
  - { k: "Modelo", v: "Programación lineal π(c, b) con perturbaciones del lado derecho b" }
  - { k: "Medida", v: "Módulo de Lipschitz del conjunto factible (propiedad de Aubin)" }
  - { k: "Método", v: "Restricciones activas + distancia mínima a una envoltura convexa (problema cuadrático)" }
  - { k: "Herramientas", v: "MATLAB: linprog, quadprog" }
  - { k: "Resultado", v: "x̄ = (0, 30), coste 120 €, lip ≈ 0,7071" }
visual: "tfg"
borrador: false
---

## La idea

Muchas empresas deciden cuánto producir, comprar o invertir resolviendo problemas de **programación lineal**: buscan la mejor opción posible (la más barata o la más rentable) respetando unas condiciones, como la materia prima disponible, la capacidad de las máquinas o los pedidos mínimos.

Pero esas condiciones casi nunca son exactas. ¿Qué pasa si mañana llega un poco menos de material o cambia un contrato? Mi TFG, dirigido por la profesora M. J. Cánovas en la Universidad Miguel Hernández, trata justo de eso: **medir cuánto puede moverse la solución cuando los datos cambian ligeramente**. Esa medida se llama *módulo de Lipschitz*.

## Qué hice

- Repasé la teoría que hay detrás: qué es el conjunto de soluciones posibles y cómo se comporta ante pequeñas perturbaciones (la llamada propiedad de Aubin).
- Implementé en **MATLAB** una fórmula que permite calcular ese módulo paso a paso, a partir de la solución del problema y de un problema auxiliar de distancias.
- Lo apliqué a un caso empresarial: una fábrica con dos productos que debe minimizar costes cumpliendo límites de material, de capacidad y de demanda mínima.

## Detalle técnico

- **Marco.** Problema lineal π(c, b): minimizar c′x sujeto a Ax ≤ b. Se estudia cómo cambia el conjunto factible F(b) cuando se perturba el lado derecho b. La medida es el módulo de Lipschitz de F en (b̄, x̄), asociado a la propiedad de Aubin.
- **Cálculo.** El módulo es el inverso de la distancia del origen a la envoltura convexa de los gradientes de las restricciones activas en x̄. Esa distancia se obtiene con un problema cuadrático: minimizar x′x sujeto a x = Σ λᵢaᵢ, con Σ λᵢ = 1 y λᵢ ≥ 0.
- **Implementación en MATLAB.** `linprog` resuelve el primal y devuelve las restricciones activas y sus multiplicadores. `quadprog` calcula la distancia mínima, y el módulo sale como 1/‖z*‖.
- **Caso aplicado.** x̄ = (0, 30) con coste 120 €. La única restricción activa es −x₁ − x₂ ≤ −30, con multiplicador λ = 4. La distancia es ‖(−1, −1)‖ = √2 ≈ 1,4142, así que lip ≈ 0,7071.

## Qué descubrí

En el ejemplo, lo óptimo era fabricar 30 unidades de uno de los productos y ninguna del otro, con un coste de 120 €. El módulo de Lipschitz salió 0,71: si los límites del problema cambian un poco, el conjunto de planes de producción posibles se desplaza como mucho unas 0,7 veces ese cambio. Dicho de otra forma, el problema es **estable** frente a pequeñas perturbaciones de sus datos.

Me quedo con la idea de fondo, que conecta con lo que hago ahora: una respuesta no vale solo por ser la mejor hoy, también importa cuánto aguanta cuando el mundo cambia un poco.

## Qué aporta a Marketing Science

Repartir un presupuesto entre canales con un modelo de respuesta es un problema de optimización con restricciones. Saber cuánto se mueve la solución cuando cambian los supuestos (curvas de saturación, presupuesto total, mínimos por canal) es lo que separa una recomendación robusta de una frágil.
