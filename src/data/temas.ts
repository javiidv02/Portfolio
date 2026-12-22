// Temáticas de la página Proyectos, en el orden en que se muestran. Las que no tienen proyectos publicados no aparecen.
// Dentro de cada una van del más reciente al más antiguo; con `enOrden`, al revés (primero el TFG y luego su continuación).
// Para añadir una, basta con sumarla aquí y usar su nombre en el campo `tema` del proyecto.
export const temas = [
  { nombre: "TFG", texto: "Mi Trabajo de Fin de Grado y su continuación.", enOrden: true },
  { nombre: "Optimización", texto: "Decidir el mejor reparto cuando hay límites." },
  { nombre: "Inteligencia Artificial", texto: "Automatizar tareas con IA generativa." },
  { nombre: "Machine Learning", texto: "Modelos que aprenden a clasificar con datos." },
] as const;

export const nombresTemas = temas.map((t) => t.nombre);
