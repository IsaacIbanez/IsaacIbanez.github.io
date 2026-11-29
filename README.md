# Portfolio de Isaac Ibáñez Millán

Portfolio personal de una sola página, con estética de terminal sobria, pensado para GitHub Pages.

- **HTML real y semántico.** Todo el contenido se genera como HTML estático en el build, no se inyecta con JavaScript. La página se lee completa sin JS.
- **Un único archivo de textos.** Todo lo que lee el visitante está en `data/site.js`. La galería se gestiona en `data/photos.json`.
- **Sin dependencias.** Ni frameworks ni paquetes npm: el build y el servidor de desarrollo son scripts de Node de pocas líneas. No hay `node_modules` ni lockfile.
- **Sin emojis.** El build falla si aparece alguno en los datos o en el código.

## Contenido

1. [Estructura](#estructura)
2. [Puesta en marcha](#puesta-en-marcha)
3. [Personalización](#personalización)
4. [Borradores](#borradores)
5. [Fotografías](#fotografías)
6. [Proyectos](#proyectos)
7. [Diseño](#diseño)
8. [Accesibilidad y rendimiento](#accesibilidad-y-rendimiento)
9. [Seguridad](#seguridad)
10. [Despliegue](#despliegue)
11. [Checklist: cómo publicar en GitHub Pages](#checklist-cómo-publicar-en-github-pages)
12. [Checklist: cómo añadir fotos y proyectos](#checklist-cómo-añadir-fotos-y-proyectos)

## Estructura

```
.
├── data/
│   ├── site.js              Textos y configuración de todo el sitio
│   └── photos.json          Lista de fotos de la galería
├── src/                     Se copia tal cual a dist/
│   ├── css/main.css         Estilos (tokens de diseño al principio)
│   ├── js/main.js           Mejora progresiva: prompt animado, lightbox, barra de estado
│   └── assets/
│       ├── photos/          Tus fotografías
│       ├── favicon.svg
│       ├── apple-touch-icon.png
│       ├── og-image.svg     Fuente de la tarjeta para redes
│       └── og-image.png     Tarjeta para redes (1200 x 630)
├── scripts/
│   ├── build.mjs            Genera dist/ a partir de data/ y src/
│   ├── dev.mjs              Servidor local con recarga automática
│   └── lib/
│       ├── render.mjs       Plantillas HTML, una función por sección
│       ├── checks.mjs       Validación del contenido
│       ├── html.mjs         Escapado y utilidades de plantilla
│       └── image-size.mjs   Lee ancho y alto de las fotos
├── .github/
│   ├── workflows/deploy.yml Despliegue automático en GitHub Pages
│   └── dependabot.yml       Mantiene al día las acciones del workflow
├── CNAME                    Dominio propio (comentado por defecto)
├── package.json
└── README.md
```

`dist/` es la salida del build. No se versiona: la genera y publica GitHub Actions.

### Por qué hay un build si el sitio es HTML, CSS y JS sin frameworks

Los requisitos piden dos cosas a la vez: editar los textos en un único archivo de datos y que el contenido sea HTML real, visible sin JavaScript. La única forma de cumplir ambas es generar el HTML antes de publicar. Eso es lo que hace `scripts/build.mjs`, con Node y nada más. El resultado en `dist/` es un sitio estático corriente.

## Puesta en marcha

Requisito: [Node.js](https://nodejs.org/) 20 o superior. No hay que ejecutar `npm install`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Compila, sirve el sitio en `http://localhost:5173` y recarga el navegador al guardar cambios en `data/` o `src/` |
| `npm run build` | Valida el contenido y genera `dist/` |
| `npm run check` | Solo valida el contenido, sin escribir nada |
| `npm run preview` | Compila y sirve el sitio sin vigilar cambios |

Opciones útiles:

```bash
npm run dev -- --drafts       # incluye las entradas marcadas como borrador
npm run dev -- --port=8080    # usa otro puerto
```

## Personalización

Abre `data/site.js`. Cada bloque lleva un comentario que explica sus campos.

| Bloque | Contenido |
| --- | --- |
| `meta` | URL pública, título, descripción, idioma y política de seguridad |
| `person` | Nombre, titular, prompt (`isaac@htb`), ciudad y zona horaria del reloj |
| `links` | GitHub, LinkedIn y email. Se usan en el hero y en el pie |
| `hero` | Texto de presentación y comandos que se "teclean" |
| `about` | Párrafos de presentación |
| `education`, `experience` | Entradas con fechas. La experiencia se muestra como línea de tiempo |
| `projects` | Tarjetas de proyecto. Ver [Proyectos](#proyectos) |
| `photography` | Título e introducción de la galería |
| `skills` | Grupos de habilidades, impresos como la salida de `ls` |
| `certifications` | Certificaciones con emisor y fechas |
| `contact` | Texto del pie con estilo de terminal |
| `labels` | Textos de la interfaz (enlace de salto, botones del visor de fotos, etc.) |

Reglas del archivo:

- **Fechas** en formato `"AAAA-MM"` o `"AAAA"`. Con `end: null` se muestra "Present" y, en experiencia, la marca de puesto actual. Se formatean según `meta.lang`.
- **Texto en línea.** En los párrafos puedes usar `` `código` `` y `[texto del enlace](https://ejemplo.com)`. Todo lo demás se escapa.
- **Secciones vacías.** Una sección sin contenido no se genera y desaparece de la barra de estado.
- **Idioma.** El sitio está en inglés. Para cambiarlo, traduce los textos y `labels`, y ajusta `meta.lang`.

Pendiente antes de publicar (el build te lo recuerda con avisos):

- Sustituir el enlace de LinkedIn de ejemplo en `links`.
- Completar los borradores de proyectos, skills y certificaciones (ver siguiente apartado).
- Cambiar las fotos de muestra por las tuyas.
- Si cambias nombre o titular, actualizar también `src/assets/og-image.svg` y exportarlo de nuevo a PNG (las instrucciones están dentro del propio SVG).

## Borradores

Cualquier entrada de `projects.items`, `skills.groups`, `certifications.items`, `education.items` o `experience.items` que tenga `draft: true` se queda fuera del sitio publicado.

El repositorio incluye como borrador tres plantillas de proyecto, cinco grupos de skills y una certificación. Para publicarlas:

1. Sustituye los textos de ejemplo por los tuyos.
2. Borra la línea `draft: true` de esa entrada.
3. Comprueba el resultado con `npm run dev`.

Para ver cómo quedan las plantillas antes de rellenarlas: `npm run dev -- --drafts`.

## Fotografías

Las fotos viven en `src/assets/photos/` y se listan en `data/photos.json`, en el orden en que quieres que aparezcan:

```json
{
  "src": "assets/photos/lleida-seu-vella.jpg",
  "alt": "Descripción de la imagen para quien no puede verla",
  "caption": "Texto que aparece debajo de la foto",
  "location": "Lleida, Catalunya"
}
```

| Campo | Obligatorio | Uso |
| --- | --- | --- |
| `src` | Sí | Ruta de la imagen, relativa a `src/` |
| `alt` | Sí | Texto alternativo. El build falla si falta |
| `caption` | No | Pie de foto, también visible en el visor |
| `location` | No | Lugar, en tipografía monoespaciada bajo el pie |
| `thumb` | No | Miniatura más ligera para la cuadrícula. El visor abre `src` |

Lo que hace el sitio por ti:

- Lee el ancho y el alto de cada imagen en el build (JPEG con rotación EXIF, PNG, WebP, AVIF, GIF y SVG) y reserva su espacio, de modo que la página no salta al cargar.
- Carga las fotos de forma diferida (`loading="lazy"`).
- Coloca la cuadrícula en una, dos o tres columnas según el ancho de pantalla.
- Abre cada foto en un visor a pantalla completa con teclado (flechas y Esc), gesto de deslizar y retorno del foco. Sin JavaScript, la miniatura enlaza al archivo.
- Avisa si hay archivos en la carpeta que no están en el JSON, y falla si el JSON apunta a un archivo que no existe.

Recomendaciones de exportación: lado largo de 1600 a 2000 px, JPEG o WebP con calidad en torno a 80 y perfil sRGB. Por debajo de 400 kB por foto la galería carga con soltura. No hay recorte: se respeta la proporción original de cada imagen.

## Proyectos

Cada proyecto es un objeto dentro de `projects.items`. El primero que tenga `featured: true` ocupa la tarjeta grande con marco de detección; el resto se reparte en una cuadrícula.

| Campo | Obligatorio | Uso |
| --- | --- | --- |
| `id` | Sí | Identificador único. Genera el ancla `#project-<id>` |
| `name` | Sí | Nombre |
| `summary` | Sí | Dos o tres frases |
| `featured` | No | `true` para la tarjeta destacada |
| `award` | No | Texto de la etiqueta tipo pill |
| `awardTone` | No | `"primary"` (relleno, por defecto) o `"secondary"` (contorno ámbar) |
| `context` | No | Línea de contexto bajo el nombre |
| `highlights` | No | Lista de `{ term, text }`. Solo en la tarjeta destacada |
| `team` | No | Lista de nombres |
| `stack` | No | Lista de tecnologías |
| `repo` | No | URL del repositorio. Sin ella, la tarjeta no muestra enlace |
| `benchmark` | No | Comparativa antes y después con barras a escala |
| `figure` | No | Ilustración de la tarjeta destacada. Disponible: `"tread-scan"` |

La forma de pill se reserva para premios y menciones, para que se reconozcan de un vistazo. El stack usa etiquetas rectangulares.

## Diseño

Todos los colores, tipografías y espaciados son variables CSS definidas al principio de `src/css/main.css`. Cambiarlas ahí cambia el sitio entero.

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#0a0e14` | Fondo |
| `--surface`, `--surface-raised` | `#10151d`, `#151b25` | Tarjetas y barra de estado |
| `--text`, `--text-strong`, `--muted` | `#cfd6df`, `#f1f4f8`, `#8f9bab` | Texto |
| `--accent` | `#2de1c2` | Identidad y estado: prompt, cursor, marco de detección, premio |
| `--amber` | `#ffb454` | Todo lo que se puede pulsar, y el puesto actual |
| `--gallery` | `#0b0c0d` | Fondo neutro de la galería, para que las fotos pongan el color |

Elementos propios de la identidad:

- **Barra de estado tipo tmux**, fija abajo, como navegación. Marca con un asterisco la sección actual, muestra el progreso de lectura en su borde superior y la hora local de Lleida. En pantallas pequeñas se despliega hacia arriba como el selector de ventanas de tmux.
- **Hero como sesión de terminal.** El nombre es la salida de `whoami`. Los comandos siguientes se teclean al cargar; cualquier interacción salta la animación.
- **Marco de detección** de cuatro esquinas: permanente en el proyecto destacado, al pasar el cursor o enfocar en el resto de tarjetas y, en blanco neutro, en las fotos.

Tipografías: JetBrains Mono para titulares y datos, Inter para texto largo. Se cargan desde Google Fonts. Para alojarlas en el propio sitio:

1. Copia los archivos `.woff2` en `src/assets/fonts/`.
2. Añade las reglas `@font-face` al principio de `src/css/main.css`.
3. En `scripts/lib/render.mjs`, elimina la constante `FONT_STYLESHEET` y sus tres etiquetas `<link>` en `head()`, y quita los dos dominios de Google de `contentSecurityPolicy()`.

## Accesibilidad y rendimiento

Accesibilidad:

- Estructura con `header`, `nav`, `main`, `section` y `footer`; un solo `h1` y jerarquía de encabezados sin saltos.
- Enlace "Skip to content" como primer elemento enfocable y foco visible en todos los controles.
- La barra de navegación es fija, pero `scroll-padding` garantiza que nunca tape el elemento enfocado.
- Los prompts decorativos se ocultan a los lectores de pantalla; el contenido que anuncian no.
- Contraste AA o superior en todas las combinaciones de texto y fondo.
- `prefers-reduced-motion`: sin tecleo, sin entradas animadas, sin parpadeo del cursor y sin desplazamiento suave.
- Visor de fotos sobre `<dialog>` nativo: foco atrapado, cierre con Esc y retorno del foco.
- Hoja de impresión y soporte básico de `forced-colors`.

Rendimiento:

- Una hoja de estilos y un script con `defer`, ambos sin dependencias. Sin imágenes en el hero.
- El nombre del hero es texto y está presente desde el primer pintado.
- Fotos con dimensiones reservadas y carga diferida.
- CSS y JS se enlazan con un hash de contenido, de modo que una publicación nueva nunca sirve archivos antiguos de caché.
- Las entradas al hacer scroll animan solo `opacity` y `transform`.

Estas decisiones apuntan a puntuaciones altas en Lighthouse, pero conviene medirlo sobre el sitio publicado: depende del peso de tus fotos y de la red.

## Seguridad

Con `meta.csp: true` el build incluye una Content-Security-Policy estricta en una etiqueta `<meta>`:

- Solo se cargan recursos del propio sitio y las tipografías de Google Fonts.
- No hay estilos ni manejadores en línea. El único script en línea (una línea que marca que hay JavaScript) se autoriza por su hash SHA-256, que el build calcula solo.
- `object-src 'none'`, `base-uri 'self'` y `form-action 'none'`.

Si añades un recurso externo (analítica, un vídeo incrustado), amplía la política en `contentSecurityPolicy()` dentro de `scripts/lib/render.mjs` o pon `meta.csp` a `false`. Cabeceras como `frame-ancestors` no se pueden fijar desde una etiqueta `<meta>` y GitHub Pages no permite cabeceras propias.

Además, las plantillas escapan todo el contenido por defecto y el servidor de desarrollo no sirve rutas fuera de `dist/`.

## Despliegue

`.github/workflows/deploy.yml` compila y publica el sitio en cada push a `main`. No hay paso de instalación porque no hay dependencias. Si el contenido no es válido (falta un `alt`, un archivo no existe, hay un emoji), el despliegue se detiene y el sitio publicado no cambia.

Las rutas a CSS, JS e imágenes son relativas, así que el sitio funciona igual en `https://usuario.github.io/` que en `https://usuario.github.io/repositorio/`. Lo único que hay que ajustar es `meta.url` en `data/site.js`, que se usa para el enlace canónico, el sitemap, las tarjetas de redes y la página 404.

### Dominio propio

1. En el repositorio: Settings > Pages > Custom domain. Escribe el dominio y activa "Enforce HTTPS" cuando esté disponible.
2. En tu proveedor de DNS, crea un registro `CNAME` de `www` hacia `isaacibanez.github.io`. Para el dominio raíz, usa los registros que indica la [guía oficial de GitHub](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site).
3. Cambia `meta.url` por la nueva dirección.
4. Opcional: descomenta la última línea de `CNAME` con tu dominio. El build copia el archivo a `dist/` solo cuando contiene un dominio sin comentar. Con despliegue por GitHub Actions el dominio que cuenta es el del paso 1; el archivo queda como referencia dentro del repositorio.

## Checklist: cómo publicar en GitHub Pages

- [ ] Crear el repositorio en GitHub. Si se llama `IsaacIbanez.github.io`, el sitio se sirve en `https://isaacibanez.github.io/`. Con cualquier otro nombre, en `https://isaacibanez.github.io/<nombre>/`.
- [ ] Poner en `meta.url` (`data/site.js`) la dirección final, con barra al final.
- [ ] Sustituir el enlace de LinkedIn de ejemplo en `links`.
- [ ] Completar los borradores y borrar su `draft: true`.
- [ ] Ejecutar `npm run check` y resolver errores y avisos.
- [ ] Revisar el sitio en local con `npm run dev`, también en ancho de móvil.
- [ ] Subir el código a la rama `main`:
  ```bash
  git init
  git add .
  git commit -m "Initial portfolio"
  git branch -M main
  git remote add origin https://github.com/IsaacIbanez/<repositorio>.git
  git push -u origin main
  ```
- [ ] En GitHub: Settings > Pages > Build and deployment > Source: **GitHub Actions**.
- [ ] Esperar a que termine el workflow "Deploy to GitHub Pages" en la pestaña Actions y abrir la URL que muestra.
- [ ] Comprobar en el sitio publicado: navegación con teclado, visor de fotos, página 404 (abre una ruta inexistente) y la tarjeta al compartir el enlace.
- [ ] Opcional: configurar el dominio propio (ver [Dominio propio](#dominio-propio)).

## Checklist: cómo añadir fotos y proyectos

Fotos:

- [ ] Exportar la foto (lado largo de 1600 a 2000 px, JPEG o WebP, sRGB).
- [ ] Copiarla a `src/assets/photos/` con un nombre en minúsculas y sin espacios.
- [ ] Añadir su entrada en `data/photos.json` con `src`, `alt`, `caption` y `location`, en la posición donde quieres que aparezca.
- [ ] Borrar del JSON y de la carpeta las fotos de muestra (`placeholder-*.svg`) que ya no uses.
- [ ] Ejecutar `npm run dev` y comprobar la cuadrícula y el visor.
- [ ] Hacer commit y push. El despliegue es automático.

Proyectos:

- [ ] Añadir un objeto a `projects.items` en `data/site.js` con `id`, `name` y `summary`, o rellenar una de las plantillas en borrador.
- [ ] Añadir los campos opcionales que apliquen: `context`, `team`, `stack`, `repo`, `award`, `benchmark`.
- [ ] Para destacarlo, poner `featured: true` y quitárselo al que lo tuviera. Solo se destaca uno.
- [ ] Ordenar la lista: se muestran en el orden del archivo, con el destacado siempre primero.
- [ ] Ejecutar `npm run check`, revisar con `npm run dev`, y hacer commit y push.
