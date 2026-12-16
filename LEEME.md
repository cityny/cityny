# CV web (cv-portfolio)

Todo el contenido sale de `data/static.json` (español e inglés). Se edita con el
editor de la propia web (tres clics en el nombre del pie → lápiz → clave) o
directamente en el archivo. Cada cambio en `cv-portfolio/` que llega a `main`
publica la web y regenera los PDF (`.github/workflows/deploy-cv.yml` con
`.github/scripts/cv-pdf.mjs`): `pdf/cv-es.pdf`, `cv-en.pdf`, `cv-es-en.pdf` y
`cv-apa.pdf`, en unos minutos. El bot de empleos descarga esos PDF en cada envío.

## Vistas: enfocada y completa

La web se abre en la **vista enfocada** (automatización industrial), que es
también la que se imprime. El botón con el icono ↕ de la barra («Ver CV completo» al pasar el cursor) muestra
además lo que está guardado para otros perfiles. Cada elemento (categoría de
habilidades, habilidad, empleo, curso o proyecto) puede llevar:

| `"vista"` | Se ve |
|---|---|
| (sin campo) | En las dos vistas y en el PDF |
| `"completa"` | Solo al pulsar «Ver CV completo»; nunca en el PDF |
| `"enfocada"` | Solo en la vista normal y en el PDF (p. ej. una categoría que resume otras) |

En el editor es el campo «¿En qué vista se ve?».

## Proyectos en el PDF

- `"pdf_default": false`: el proyecto no entra en los PDF publicados (para que
  sigan en 2 páginas) pero se puede elegir al imprimir o desde el bot. En el
  editor: «¿Sale en el PDF de siempre?».
- `?proyectos=1,3,5` en la dirección imprime solo esos (posición en la lista,
  desde 1). El bot guarda las posiciones: **no reordenes los proyectos** sin
  repetir `cv correo` en el bot.

## Cursos

`institution_en` y `date_en` son opcionales (p. ej. «En curso» / «In progress»).

## Caché

Al cambiar JS o CSS, sube el número `?v=` en `index.html` y en los `import`
de los archivos que cambiaste (ver el comentario al inicio de `index.html`).
