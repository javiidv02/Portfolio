# AGENTS.md · Portfolio de Javier Maciá

Web personal de **Javier Maciá** (Marketing Science · Medición · Ciencia de Datos), construida con **Astro 7** (salida estática), CSS propio y contenido en Markdown. Idioma: español, salvo nombres propios de metodologías, herramientas y certificaciones oficiales que se usan habitualmente en inglés (Causal Impact, GeoLift, Marketing Mix Modeling, GA4…); se prefieren formas españolas como «Ciencia de Datos», «Inferencia Causal» o «geo-experimentos». Público objetivo: reclutadores, empresas, profesionales de Marketing Science/Data Analytics y colaboradores.

## Reglas innegociables: privacidad y trabajo local
- **Prohibido**: `git push`, desplegar en Vercel o publicar en producción sin autorización expresa del autor; formularios SaaS, analítica/píxeles, cookies, recursos o scripts de terceros en el cliente y descargar recursos durante la navegación.
- **Única excepción de servidor**: la función serverless `api/contacto.js` (Vercel, Node), que valida el formulario y envía el correo con la API HTTP de Resend. No hay base de datos ni almacenamiento de mensajes; no se registran en logs el contenido de los mensajes ni datos personales (correo, IP, nombre).
- **Prohibido**: leer o modificar `.env*`, credenciales o secretos; `git reset --hard`, `git clean -fd`, `rm -rf` u operaciones destructivas; sobrescribir cambios locales del usuario sin revisarlos. Las variables `RESEND_API_KEY`, `CONTACTO_PARA` y `CONTACTO_REMITENTE` se configuran en Vercel y nunca se escriben en el repositorio ni en el código cliente.
- El correo personal no se publica en el HTML ni en el JavaScript del cliente; el destino del formulario vive solo en `CONTACTO_PARA` (servidor).
- Se permiten enlaces externos iniciados voluntariamente por el visitante (LinkedIn, GitHub, Credly, edX, documentos públicos, documentación oficial de herramientas).
- No inventar experiencia, clientes, métricas, resultados, titulaciones, certificaciones ni enlaces. Lo dudoso va a la lista de pendientes del autor.
- Todo texto visible en español profesional, claro y conciso; sin clichés («apasionado por los datos», «transformando el futuro», etc.).

## Stack y estructura
- **Astro 7.5.2** estático (`output: "static"`), contenido en Markdown con `remark-math` + `rehype-katex`, `site: https://mi-portfolio-neon-chi.vercel.app`. Sin integraciones ni dependencias externas en cliente.
- **Única función serverless**: `api/contacto.js` (Vercel, Node, ESM, sin dependencias añadidas) atiende `POST /api/contacto` y envía el correo con Resend. Se eliminó `api/likes.js` (Upstash Redis) y las valoraciones; no hay otras llamadas a `/api/*` ni base de datos.
- **Fuentes locales**: sin Google Fonts. Pila `"IBM Plex Sans", "Segoe UI", system-ui…`, `"IBM Plex Mono", "Cascadia Mono", Consolas…` e `"IBM Plex Serif", Georgia…`: si IBM Plex está instalada se usa; si no, alternativa del sistema.

```text
api/
  contacto.js                   Función serverless (Vercel): valida, filtra spam/sinsentido, limita envíos y manda el correo con Resend
  contacto-modelo.js            Pesos del clasificador Naive Bayes (generado por scripts/entrenar-modelo.py)
src/
  layouts/Base.astro            Layout único: <head>, SEO/JSON-LD, cabecera sticky de escritorio (navegación segmentada centrada + Compartir en artículos, sin repetir el nombre), footer, tabbar móvil (Inicio, Perfil, Proyectos), scripts globales
  components/
    ContactDialog.astro         Diálogo nativo <dialog> «Escríbeme» (importa styles/contacto.css y scripts/contacto.ts)
    CabeceraPagina.astro        Banda de título de páginas interiores (barra oscura con palito y difuminado en la línea de la portada)
    Tarjeta.astro               Tarjeta de proyecto o artículo (tipo, contexto, etiquetas, pie)
    FinArticulo.astro           Pie de artículo: volver, Escríbeme, LinkedIn, Compartir y «siguiente»
    GraficoImpacto.astro        Gráfico SVG de portada (datos simulados, marcado como ilustrativo)
    Formula.astro, Chip.astro, Icono.astro, VisualProyecto.astro, visuales/*.astro
  data/perfil.ts                Datos centralizados: perfil, sobreMi, capacidades, ahora, experiencia, formación,
                                certificaciones y herramientas (con URL oficial por método/herramienta)
  data/util.ts                  formatoFecha, formatoMes, publicados, minutosLectura
  content.config.ts             Esquemas de proyectos (tipo, contexto, ficha, visual, borrador…) y posts
  content/proyectos/*.md        3 proyectos publicados + plantilla (borrador)
  content/posts/*.md            1 artículo en borrador (la sección «Ideas» se muestra solo si hay publicados)
  pages/
    index.astro                 Portada: hero, capacidades, proyectos, trayectoria, ideas (condicional), contacto
    sobre-mi.astro              «Perfil»: introducción, experiencia, formación, certificaciones, herramientas
    portfolio/index.astro, portfolio/[id].astro   Proyectos y ficha (lectura + lateral sticky con ficha, documento y siguiente)
    posts/index.astro, posts/[id].astro           «Ideas» (preparadas; /posts redirige a / si no hay publicados)
    robots.txt.ts, sitemap.xml.ts, 404.astro      SEO técnico y página 404
  styles/
    global.css                  Tokens (Corporate Analytics), componentes globales y bloque v10
    inicio.css                  Portada (hero y secciones numeradas)
    visuales.css                Gráficos de proyectos, ficha técnica y cuerpo del proyecto
    contacto.css                Estilos del diálogo de contacto
    paginas.css                 Cabeceras con imagen degradada y cuerpo esquemático de Perfil, Proyectos y fichas (v17)
    pantallas/{movil,tablet,portatil,fullhd,qhd}.css   Ajustes por rango de pantalla
  scripts/contacto.ts           Lógica del diálogo de contacto (validación, envío a /api/contacto, estados, foco)
public/
  img/ (foto, banner, logos) · documentos/ (PDFs) · favicon.svg
tests/
  contacto.test.mjs             Pruebas de api/contacto.js, límites y clasificador con `npm test` (sin red)
scripts/
  entrenar-modelo.py            Entrena el Naive Bayes del filtro antispam y regenera api/contacto-modelo.js
.opencode/agents/*.md           Agentes especialistas V2 del proyecto
opencode.jsonc                  Configuración V2: orchestrator, permisos y políticas duras
```

## Comandos locales
```powershell
npm install                          # dependencias
npm run dev -- --host 127.0.0.1      # web + /api/contacto en http://localhost:4321 (astro.config.mjs emula la función)
npx vercel dev --listen 4321         # alternativa con el entorno real de Vercel
npm test                             # pruebas de api/contacto.js (sin red)
npm run build                        # build estática en dist/
npm run preview                      # previsualizar la build
```
En `astro dev`, el plugin de `astro.config.mjs` sirve `/api/contacto` con la misma función; sin `RESEND_API_KEY`/`CONTACTO_PARA` en el entorno responde 503 y el formulario muestra «no está disponible».
Abrir en Chrome: `Start-Process "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://localhost:4321/"`

## Identidad de marca y diseño (Corporate Analytics)
- **Cabecera**: sin logotipo ni nombre repetido en la parte superior; navegación segmentada centrada (Inicio · Perfil · Proyectos · Ideas si hay publicados) y a la derecha Compartir en artículos. En móvil no hay cabecera superior: la navegación vive en la barra inferior (Inicio, Perfil, Proyectos). El nombre aparece solo al principio (hero), en el Perfil y en el pie.
- **Posicionamiento**: medición del impacto de las decisiones de marketing con estadística, experimentación e inferencia causal; resultados traducidos en decisiones con límites e incertidumbre. Identidad independiente del empleador (t2ó solo como experiencia verificada).
- **Concepto visual**: claro, editorial, corporativo y técnicamente sofisticado. Sin neón, glassmorphism, sombras exageradas, animaciones pesadas, partículas ni apariencia de plantilla SaaS.
- **Paleta (60-30-10, una sola familia cromática de acento)**:
  - Fondo `#F6F7F9` · Superficies `#FFFFFF` · Tinta `#152033` · Secundario `#5A6577` · Bordes `#E1E5EB` · Rejilla `#D9DEE6`
  - Azul corporativo `#1F3D6B` (acento principal; hover `#172F55`) · Azul de interacción `#2F6BB0` (enlaces y foco) · Suave `#EAF0F7`
  - Bordes de controles `#76889F` (3,6:1 sobre blanco; 3,4:1 sobre fondo, mínimo 3:1 WCAG 2.2 AA)
  - Semánticos de uso mínimo: éxito `#1D7A62`, aviso `#8A5A10`, error `#B42318`
  - **Auditoría editorial anti-plantilla (v14)**: la interfaz usa solo la familia azul corporativa (`#1F3D6B` / `#2F6BB0`) con neutros y **un único acento cálido** (`#B4531F`; texto `#9A3D15`, fondo `#FBEFE7`) reservado a las insignias de tipo de proyecto y a pequeños acentos de datos (recta perturbada del TFG, fragmento recuperado del RAG, punto de la curva ROC). Sin tramas de puntos de fondo, sin numeraciones decorativas (01–04), sin bordes de color en tarjetas ni franjas laterales, sin arcoíris de marcadores por sección, sin flechas repetidas en los botones (solo la del «Siguiente proyecto»), sin etiquetas en mayúsculas forzadas (insignias y microdatos en caja natural) y sin puntos de estado falsos. Los colores semánticos (verde del área de impacto, rojo de errores de formulario, tintes de la matriz de confusión) quedan solo en datos y validación. En la portada, Proyectos usa tarjetas puntiagudas en gris claro (`--fondo #F6F7F9`, radio 0), mientras que Capacidades y Trayectoria y formación usan recuadros puntiagudos algo más claros (`#FCFDFE`, radio 0) para diferenciarse; todas con borde `--linea` sobre secciones blancas separadas por filetes finos y «Actualmente» como banda azul con tarjeta blanca. Cada cabecera de sección es una barra oscura de 2rem de alto en escritorio (1,75rem en móvil), igual que su palito rectangular sin redondear, y del ancho de las tarjetas, con un color por sección (azul `#1F3D6B` en Capacidades y Trayectoria y formación, cálido `#9A3D15` en Proyectos), título en blanco centrado verticalmente en la barra (ajuste fino `--texto-y` por sección), palito en tono claro de la sección (`#A9C8F0`, `#F6CDB4`) y un difuminado de cuadraditos de 3 px en el extremo derecho (`public/img/trama-disolucion*.svg`) con densidad y opacidad decrecientes de forma aleatoria (sin trama ordenada). El difuminado acaba antes del enlace «Ver todos»/«Ver trayectoria completa», que se alinea a la misma altura que la barra; el subtítulo va debajo en tono oscuro. En móvil el enlace baja debajo de la barra. Las páginas interiores (Perfil, Proyectos y fichas, v17 en `src/styles/paginas.css`) siguen la misma línea: la cabecera de página es una imagen de fondo con degradado suave a sangre (`public/img/cabecera-perfil.jpg` rosa para Perfil, `public/img/cabecera-proyectos.jpg` cálida para Proyectos) con un velo blanco degradado a la izquierda para el título y el subtítulo (sin barras, palitos ni recuadros superpuestos); el cuerpo es esquemático y encuadrado: fondo blanco, filetes finos, títulos de sección con un palito rectangular, cajas claras puntiagudas para la información del Perfil, tarjetas claras encuadradas para los proyectos y fichas con cajas claras y acentos cálidos. La página 404 conserva la banda clásica.
  - **Recursos sociales**: `public/og-image.png` (1200×630) tipográfica y propia, declarada con URL absoluta en `og:image`, `og:image:width/height/alt` y `twitter:image`.
- **Tipografía**: IBM Plex Sans (texto y titulares), IBM Plex Mono (metadatos, fechas, etiquetas), IBM Plex Serif (solo prosa editorial) con alternativa local del sistema; sin peticiones externas.
- **Espaciado**: múltiplos de 4/8 px; contenedor único `--ancho: 72rem`; radios 8–12 px; pies de tarjeta con `margin-top: auto`; rejillas `minmax(0, 1fr)`; sin scroll horizontal.
- **Breakpoints**: móvil ≤760 px (1 columna, cabecera compacta + tabbar inferior) · tablet 761–1199 px (2 columnas) · escritorio ≥1200 px (12 columnas de referencia, proyecto con lateral de 20rem) · Full HD 1680–2199 px y 2K/4K ≥2200 px (escala tipográfica, mismo contenedor).
- **Accesibilidad**: WCAG 2.2 AA (texto ≥4,5:1; componentes ≥3:1), foco visible, semántica y jerarquía de encabezados, `prefers-reduced-motion`.

## Contacto por correo (diálogo nativo + función serverless)
- Un único `<dialog id="contacto">` nativo y accesible en `src/components/ContactDialog.astro` (integrado en `Base.astro`). Campos: nombre, correo, asunto y mensaje (`maxlength` alineados con el servidor), más un campo trampa `website` oculto y accesiblemente ignorado.
- Sin botones CTA «Escríbeme» ni titulares «¿Hablamos?»: el contacto se ofrece como enlaces discretos. Los disparadores son los enlaces «Email» (`data-contacto`) de la sección Contacto de la portada, del pie y del «Perfil» (lateral y móvil). El resto de vías son enlaces normales: LinkedIn y GitHub. El diálogo ya no muestra ni incrusta la dirección de correo.
- `src/scripts/contacto.ts`: delegación en `document` (idempotente, sobrevive a ClientRouter), apertura con `showModal()`, cierre con botón/Escape/clic en fondo y retorno de foco; validación accesible en cliente espejo de la del servidor; el envío hace `POST` same-origin a `/api/contacto` con `fetch` (JSON), deshabilita el botón con «Enviando…», usa timeout de 15 s y muestra estados honestos («Mensaje enviado…», errores del servidor o de conexión). No usa `mailto:` ni portapapeles.
- La sección «Actualmente» (cuarta de la portada, ancla `#contacto-seccion`) es una banda azul corporativo con los enlaces Email, LinkedIn y GitHub en la cabecera y, debajo, una tarjeta blanca a todo el ancho con Trabajo, Estudio y Exploro (3 columnas en escritorio, sin título interno). Sin textos persuasivos.
- El listener de `submit` va en **fase de captura** y corta la propagación para que `ClientRouter` (Astro) no intercepte el envío del formulario.
- `api/contacto.js`: solo `POST`; exige `Content-Type: application/json`, mismo origen (`Origin`/`Sec-Fetch-Site`) y cuerpo ≤ 16 KB; validación y límites en servidor (2–80 nombre, correo válido ≤ 254, 1–120 asunto, 10–3000 mensaje); descarta en silencio bots (campo trampa relleno o `_espera` < 1200 ms medido en cliente); filtro antispam local: Naive Bayes multinomial (`api/contacto-modelo.js`, entrenado con `scripts/entrenar-modelo.py`) sobre asunto + mensaje más heurísticas de sinsentido (palabras sin vocales, repeticiones, ratio de vocales): probabilidad ≥ 0,9 o sinsentido → 422 sin enviar; 0,6–0,9 → se envía con asunto `[Web][¿Spam?] …` y aviso al principio del cuerpo; límite en memoria de 3 mensajes por correo electrónico y 24 h y 10 mensajes por IP y 10 min (al superarlo, 429 con `Retry-After`; los rechazos y errores de validación no consumen cuota); llamada a Resend con `reply_to` del visitante, asunto `[Web] …`, cuerpo en texto plano y timeout de 8 s; respuestas genéricas sin detalles internos; logs solo con estado HTTP o tipo de error.
- Variables de entorno del servidor: `RESEND_API_KEY` y `CONTACTO_PARA` (obligatorias) y `CONTACTO_REMITENTE` (opcional; por defecto `Portfolio <onboarding@resend.dev>`, válido para enviar a la dirección de la cuenta de Resend; para otros remitentes, verificar dominio). Si faltan, la función responde 503 sin revelar configuración.

## Orquestación de agentes (OpenCode V2)
- `opencode.jsonc`: `"$schema": "https://opencode.ai/config.json"`, clave plural `agents`, `experimental.subagent_depth: 1`, `policies` duras (`git push`, `git reset --hard`, `git clean`, `rm -rf`, `vercel`, lectura/edición de `.env*`) con `tool.use`, y `agents.orchestrator` (modelo DeepSeek del entorno, `steps: 40`, permisos `subagent`: denegar `*` y permitir solo los IDs registrados).
- Especialistas en `.opencode/agents/<nombre>.md` (`mode: subagent`, `description`, `steps` explícitos, permisos limitados y `subagent` denegado): `repo-auditor`, `brand-strategist`, `layout-architect`, `design-system-builder`, `ui-section-builder`, `content-editor`, `contact-engineer`, `qa-auditor`.
- **Propiedad exclusiva de archivos (single-writer)** y fases con puerta de verificación: auditoría → marca y arquitectura → configuración/validación → implementación → QA.
- **Verificación**: el CLI `opencode` instalado en esta máquina es V1 (1.19.6) y no puede validar un proyecto V2 (`opencode debug config` falla por incompatibilidad de su base de datos/global V2); la configuración del proyecto se validó con un analizador JSONC y contraste con la documentación V2 vigente.

## Privacidad y edición local
- No hay cookies, analítica ni recursos de terceros en el cliente. El formulario de contacto envía el mensaje por HTTPS a la propia web (`/api/contacto`), que lo reenvía a Resend para entregarlo por correo; la web no almacena el mensaje en base de datos ni en logs. El correo de destino y la clave de API solo existen como variables de entorno en Vercel. El clasificador bayesiano se ejecuta dentro de la propia función: el mensaje no se envía a ningún servicio de IA externo ni se entrena con datos de visitantes.
- Antes de editar: `git status --short --branch`; preservar cambios locales ajenos. No hacer commits ni cambios remotos sin autorización.
