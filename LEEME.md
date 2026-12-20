# Portfolio de Javier Maciá

Web personal de **Javier Maciá** (Marketing Science · Measurement · Data Analytics), hecha con [Astro](https://astro.build). Cada cambio que se sube a `main` se publicaría automáticamente en Vercel (trabaja siempre en local y no hagas `git push` sin querer publicar).

## Dónde está cada cosa

| Quiero cambiar… | Archivo |
| --- | --- |
| Datos de perfil, propuesta de valor, «Ahora mismo» | `src/data/perfil.ts` |
| Tarjetas de capacidades (título, nivel y texto) | `capacidades` en `src/data/perfil.ts` |
| Experiencia, formación y certificaciones | `experiencia`, `formacion` y `certificaciones` en `src/data/perfil.ts` |
| Herramientas y métodos (con enlace oficial) | `herramientas` en `src/data/perfil.ts` |
| Textos de «Perfil» (Sobre mí) | `sobreMi` en `src/data/perfil.ts` |
| Un proyecto | `src/content/proyectos/*.md` (cabecera: `tipo`, `contexto`, `ficha`, `documento`/`repositorio`, `visual`) |
| Una idea o artículo | `src/content/posts/*.md` (`borrador: false` para publicarlo; la sección «Ideas» aparece sola) |
| CV y diplomas en PDF | `public/documentos/` |
| Colores, tipografía y componentes globales | `src/styles/global.css` |
| Portada (hero y secciones) | `src/pages/index.astro` y `src/styles/inicio.css` |
| Gráficos de proyectos | `src/components/visuales/*.astro` y `src/styles/visuales.css` |
| Ajustes por pantalla | `src/styles/pantallas/{movil,tablet,portatil,fullhd,qhd}.css` |
| Diálogo de contacto «Escríbeme» | `src/components/ContactDialog.astro`, `src/scripts/contacto.ts`, `src/styles/contacto.css` |

## Añadir un proyecto o un artículo

1. Copia `src/content/proyectos/plantilla-proyecto.md` (o un post existente).
2. Cambia el nombre del archivo: será la dirección de la página.
3. Rellena la cabecera (`titulo`, `resumen`, `fecha`, `etiquetas`, `tipo`, `contexto`, `ficha`, `repositorio` o `documento`).
4. Escribe el texto debajo, en Markdown (las fórmulas LaTeX van entre `$…$` o `$$…$$`).
5. Pon `borrador: false` para publicarlo.

Los proyectos son académicos o personales: no los presentes como encargos de cliente. Los artículos en borrador no se muestran en el menú ni en la portada.

## Añadir un diploma o certificado

1. Sube el PDF a `public/documentos/`, por ejemplo `diploma-grado-estadistica.pdf`.
2. En `src/data/perfil.ts`, escribe su ruta en el campo `documento`: `"/documentos/diploma-grado-estadistica.pdf"`.
3. Para certificaciones con credencial pública (Credly, edX…), pega el enlace en `credencial`.

## Contacto por correo

Los enlaces «Email» (sección Contacto de la portada, pie y «Perfil») abren un diálogo nativo con formulario validado que prepara un `mailto:` o permite copiar el correo y el mensaje. No hay backend ni servicios externos. El correo se configura en `perfil.enlaces.email`. El resto de vías (LinkedIn, GitHub, CV) son enlaces normales.

## Probar en local

```powershell
npm install
npm run dev -- --host 127.0.0.1
```

Se abre en `http://localhost:4321/`. Para comprobar la build: `npm run build`.
