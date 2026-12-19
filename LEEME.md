# Portfolio de Javier Maciá Davó

Web personal hecha con [Astro](https://astro.build) y publicada en Vercel. Cada cambio que se sube a la rama `main` se publica automáticamente.

## Dónde está cada cosa

| Quiero cambiar…                              | Archivo                                   |
| -------------------------------------------- | ----------------------------------------- |
| Textos de perfil, experiencia, formación, certificaciones | `src/data/perfil.ts`          |
| Un proyecto                                  | `src/content/proyectos/*.md`              |
| Un post                                      | `src/content/posts/*.md`                  |
| Actualizaciones de perfil y trayectoria (portada) | `actualizaciones` en `src/data/perfil.ts` |
| Diplomas y certificados en PDF               | `public/documentos/`                      |
| Colores y tipografía                         | `src/styles/global.css`                   |

## Añadir un proyecto o un post

1. Copia `src/content/proyectos/plantilla-proyecto.md` (o un post existente).
2. Cambia el nombre del archivo: será la dirección de la página.
3. Rellena la cabecera (`titulo`, `resumen`, `fecha`, `etiquetas`, `repositorio`).
4. Escribe el texto debajo, en Markdown.
5. Pon `borrador: false` para publicarlo.

## Añadir un diploma

1. Sube el PDF a `public/documentos/`, por ejemplo `diploma-grado-estadistica.pdf`.
2. En `src/data/perfil.ts`, escribe su ruta en el campo `documento`: `"/documentos/diploma-grado-estadistica.pdf"`.

Para las certificaciones con credencial pública (Credly, edX…), pega el enlace en el campo `credencial`.

## Probar en local

```
npm install
npm run dev
```
