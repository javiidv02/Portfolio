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
| Diplomas y certificados en PDF | `public/documentos/` |
| Colores, tipografía y componentes globales | `src/styles/global.css` |
| Portada (hero y secciones) | `src/pages/index.astro` y `src/styles/inicio.css` |
| Gráficos de proyectos | `src/components/visuales/*.astro` y `src/styles/visuales.css` |
| Ajustes por pantalla | `src/styles/pantallas/{movil,tablet,portatil,fullhd,qhd}.css` |
| Diálogo de contacto «Escríbeme» | `src/components/ContactDialog.astro`, `src/scripts/contacto.ts`, `src/styles/contacto.css` |
| Envío del formulario de contacto (backend) | `api/contacto.js` |
| Clasificador multiclase del filtro de contacto | `api/contacto-modelo.js`, `scripts/entrenar-modelo.py`, `scripts/generar_sinteticos.py` |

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

Los enlaces «Email» (sección Contacto de la portada, pie y «Perfil») abren un diálogo nativo con formulario validado (nombre, correo, asunto y mensaje). Al enviarlo, la web hace un `POST` a `/api/contacto`, una función serverless de Vercel (`api/contacto.js`) que manda el correo con [Resend](https://resend.com) y responde al visitante sin salir de la página. Tu dirección no aparece en el HTML ni en el JavaScript: el destino vive en la variable de entorno `CONTACTO_PARA`. El resto de vías (LinkedIn, GitHub) son enlaces normales.

Para que el envío funcione en Vercel hay que configurar estas variables de entorno en el panel del proyecto (Settings → Environment Variables), nunca en el repositorio:

| Variable | Obligatoria | Valor |
| --- | --- | --- |
| `RESEND_API_KEY` | Sí | Clave de API de tu cuenta de Resend |
| `CONTACTO_PARA` | Sí | Dirección que recibe los mensajes |
| `CONTACTO_REMITENTE` | No | Remitente verificado, p. ej. `Portfolio <contacto@tudominio.com>`; por defecto `Portfolio <onboarding@resend.dev>`, que solo entrega a la dirección de la cuenta de Resend |

Privacidad y seguridad: el mensaje no se guarda en ninguna base de datos ni se escribe en logs; el formulario incluye un campo trampa y un tiempo mínimo de espera contra bots, y la función aplica validación, límite de tamaño, comprobación de mismo origen, un filtro propio multiclase (`legit`, `spam`, `publicidad`, `inapropiado` y `sin_sentido`) entrenado con `scripts/entrenar-modelo.py` (TF-IDF + regresión logística, validado con validación cruzada y datos sintéticos deterministas de `scripts/generar_sinteticos.py`) más heurísticas de sinsentido: rechaza con 422 el spam, la publicidad no solicitada, el lenguaje inapropiado y los mensajes incompletos o sin sentido; los dudosos, y las ofertas de empleo o solicitudes de protección de datos que parezcan spam, se envían marcados como `[Web][¿Spam?]`; límites de 3 mensajes por correo electrónico y día (y 10 mensajes o 30 intentos por IP cada 10 minutos). Los contadores viven en la memoria de cada instancia de Vercel, así que pueden reiniciarse; para un límite por IP más firme, añade una regla de «Rate Limit» sobre `/api/contacto` en el Firewall de Vercel. El clasificador se ejecuta en la propia función: el mensaje no se envía a ningún servicio de IA externo. Si el envío falla, el visitante ve un aviso honesto y puede reintentarlo.

La política de privacidad está en `src/pages/privacidad.astro`: actualízala si cambian los datos, los plazos o los proveedores.

Para regenerar el modelo en local (requiere Python con scikit-learn; el runtime de Vercel solo necesita Node): `python scripts/generar_sinteticos.py` crea el corpus sintético `datos/sinteticos.jsonl`, y `python scripts/entrenar-modelo.py --raw <carpeta-corpus-reales>` compara candidatos con validación cruzada estratificada, guarda las matrices de confusión en `datos/evaluacion-modelo.json` y reescribe `api/contacto-modelo.js`.

## Editar los textos desde la propia web

Solo en local, con `npm run dev`. Pulsa «Editar textos» (abajo a la derecha), haz clic en un texto y escribe. Intro o clic fuera guarda en el archivo del proyecto, Esc cancela y «Deshacer» revierte el último cambio. Los datos calculados (gráficos, métricas) no se editan aquí. Antes del primer cambio de cada sesión se guarda una copia del archivo en `node_modules/.cache/editor-textos/`. Nada se publica hasta subirlo a `main`.

## Probar en local

```powershell
npm install
npm run dev -- --host 127.0.0.1   # web + /api/contacto en http://localhost:4321
npm test                          # pruebas de la función de contacto
```

Se abre en `http://localhost:4321/`: `npm run dev` sirve también `/api/contacto` con la misma función de Vercel. Para comprobar la build: `npm run build`. Para un envío real en local, define `RESEND_API_KEY` y `CONTACTO_PARA` en el entorno antes de arrancar (o usa `npx vercel dev --listen 4321`); sin ellas el formulario avisa de que el envío no está disponible. El despliegue en Vercel se hace al subir a `main` con las variables configuradas en el panel.
