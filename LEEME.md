# Portfolio de Javier

Web estática (HTML + CSS + un poco de JavaScript). No necesita instalar nada ni compilar.

## Qué archivo tocar

- `contenido.js`: todo el texto de la web (presentación, trayectoria, intereses y proyectos). Es el único que hace falta editar.
- `index.html`, `estilos.css`, `app.js`: estructura, diseño y lógica. Solo si quieres cambiar el aspecto.

## Añadir un proyecto

1. Abre `contenido.js` y baja hasta `proyectos`.
2. Copia el bloque `{ ... }` del proyecto de ejemplo, pégalo debajo y cambia el texto.
3. Pon `borrador: true` mientras lo escribes; así no se publica.
4. Borra el proyecto de ejemplo cuando tengas el primero de verdad.

## Publicar en Vercel (una sola vez)

1. Sube esta carpeta a un repositorio de GitHub (por ejemplo `portfolio`).
2. Entra en https://vercel.com, inicia sesión con tu cuenta de GitHub y pulsa **Add New → Project**.
3. Elige el repositorio `portfolio` y pulsa **Deploy** (no hay que configurar nada: Framework "Other").
4. Vercel te da una URL tipo `portfolio-javier.vercel.app`. Puedes cambiar el nombre en Settings → Domains.

A partir de ahí, cada cambio que subas a GitHub se publica solo en un minuto.

## Ver la web en tu ordenador

Abre `index.html` con doble clic.
