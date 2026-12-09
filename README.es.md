# Guía 100% Stellar Blade

[English](README.md) · **Español**

> **Guía no oficial, sin relación con Shift Up ni Sony.** La hacen fans. No usa logos, arte, capturas ni íconos del juego.

Una guía interactiva, en español y en inglés, para llegar al 100% de Stellar Blade: el juego base, los DLC de NieR:Automata y Goddess of Victory: NIKKE y las actualizaciones gratuitas (Bayonetta incluida).

- **Hecha para usarse con Claude**: un proyecto que conoce toda la guía, y la guía como artifact, con tu progreso en tu cuenta y un asistente adentro. [Prepárala](#úsala-en-claude-recomendado).
- **Checklists** por categoría y por región, con buscador, filtros, "Ocultar conseguidos", contadores y barras de progreso.
- **Mapas esquemáticos propios** de cada región, con cada punto marcado como aproximado o confirmado, modo edición para corregir puntos y agregar pines, y la opción de ver los puntos encima de tu propia captura del mapa del juego.
- **"Cerca de mí"**: tocas el mapa o eliges un campamento y te lista lo que te falta alrededor, del más cercano al más lejano.
- **Varias partidas** (primera, NG+, NG++…) con progreso separado; lo que se acumula entre partidas (latas, campamentos, trajes, banco de datos, peces) se cuenta solo.
- **Español e inglés**: el botón **ES / EN** de arriba cambia toda la guía, sin recargar y sin tocar tu progreso.
- **Modo sin spoilers**: eliges hasta qué región vas y se ocultan jefes, regiones y finales posteriores.

Sin backend, sin anuncios y sin rastreo. También funciona [sin Claude](#otras-formas-computadora-y-celular), en computadora o celular.

## Úsala en Claude (recomendado)

Se preparan dos cosas, una sola vez: un **proyecto**, para que Claude conozca la guía, y el **artifact**, que es la guía misma con sus mapas, tu progreso y un asistente. Cada uno funciona también sin el otro. Después puedes abrir los dos en Claude web, en la app de escritorio y en la del celular.

### 1. Crea el proyecto

1. En claude.ai, crea un **Proyecto** (por ejemplo, "Stellar Blade 100%").
2. Agrega el conocimiento, con una de estas dos opciones:
   - **Con GitHub:** en el conocimiento del proyecto, toca **+** → **GitHub**, elige este repositorio y selecciona la carpeta `claude/conocimiento/`. Cuando la guía cambie, usa el botón de sincronizar. Solo funciona en proyectos privados y, si el repositorio es privado, tienes que darle acceso a la app de Claude en GitHub.
   - **A mano:** sube los archivos de [`claude/conocimiento/`](claude/conocimiento/).
3. Copia el bloque de [`claude/PROJECT-INSTRUCTIONS.es.md`](claude/PROJECT-INSTRUCTIONS.es.md) en las instrucciones del proyecto.

Agrega un solo idioma: los archivos en inglés, en `claude/knowledge/`, tienen el mismo contenido.

### 2. Publica la guía como artifact

Guardar tu progreso en un artifact pide un plan de pago de Claude.

1. Consigue `index.html`: en GitHub, abre **Actions**, elige la última ejecución correcta, descarga `single-file-guide` y descomprímelo. O genéralo con `npm run build:single` (queda en `dist-single/`).
2. Súbelo a un chat de Claude y pide: *"Publica este archivo tal como está, como artifact con las capacidades `db`, `user`, `sample` y `downloads`."*
3. Si ese chat no puede publicar el archivo, pide lo mismo en [Claude Code](https://code.claude.com/docs/en/artifacts), desde la carpeta donde lo tengas. La documentación de Claude no aclara si un chat normal puede publicar un HTML que subas.
4. Abre el artifact. Empieza privado: solo tú lo ves.
5. Si ya tenías progreso en otro lado, tráelo con **Más → Importar progreso**.

El progreso se guarda en tu cuenta, en `data/users/<tu id>/progress`.

### 3. Mientras juegas

- **En el chat del proyecto:** di dónde estás o qué acabas de conseguir: *"Estoy en el Oasis del Great Desert, ¿qué me falta cerca?"*. Comparte el enlace del artifact para que Claude revise tu progreso y marque lo que consigas.
- **Si ese chat no puede abrir el artifact:** en la guía, elige dónde estás en "Cerca" o en el mapa, toca **Llevar a Claude**, luego **Solo copiar**, y pega el texto en el chat del proyecto. Trae tu partida, dónde estás y lo que te falta cerca, con sus IDs.
- **Dentro del artifact:** la guía abre en la pestaña **Claude**. Elige dónde estás y toca una de las preguntas sugeridas o escribe la tuya. También puedes preguntar desde las otras pestañas con **Pregúntale a la guía**, desde la ficha de un objeto o desde "Cerca". La primera vez, Claude te pide permiso, y cuenta para el uso de tu plan. Este asistente no tiene búsqueda web: responde con los datos de la guía y tu progreso, y te pide confirmación antes de guardar cualquier cambio.

**Sin preparar nada:** en cualquier versión de la guía, **Llevar a Claude → Copiar y abrir Claude** (en la web, está en la pestaña **Claude**) abre un chat nuevo con ese texto (dentro del artifact, después toca **Abrir Claude**). Si el chat aparece vacío, pégalo, que ya quedó copiado.

## Qué cubre

Unos 1,260 objetos: 45 trofeos, 130 trajes, 49 latas, 89 campamentos, 20 Beta Cores, 20 Body Cores, 12 exospinas, 15 módulos del Tumbler, 26 módulos del dron, núcleos de arma, 23 contraseñas, 112 documentos, 186 memory sticks, unas 300 cajas, datos de Naytiba, 25 peces en 7 lugares de pesca, 31 fotos de retos, 15 Stellar Tears, 35 misiones secundarias, 28 peticiones del tablón, las misiones de NIKKE y el Boss Challenge, además de los puntos de no retorno, los 3 finales y la barra de Lily.

El estado detallado, con lo que falta y lo que no se pudo verificar, está en [docs/STATUS.es.md](docs/STATUS.es.md).

### Cómo leer los datos

- **Nombres:** objetos, lugares y campamentos en inglés, como aparecen en el juego, con el español al lado. Los trofeos usan su nombre oficial en español (el de España; los latinoamericanos no se pudieron verificar).
- **"Sin verificar":** solo una fuente lo menciona, o las fuentes no coinciden. Cada ficha lo dice y enlaza sus fuentes.
- **"Las fuentes no coinciden":** la ficha explica en qué difieren, en lugar de elegir una versión en silencio.
- **Puntos del mapa:** los dibujé a mano sobre esquemas propios a partir de descripciones de texto. Por eso son aproximados. En las regiones lineales (sin mapa en el juego), el esquema es una ruta: sigue el orden del recorrido, no la geografía.

## Otras formas: computadora y celular

Sin Claude, la guía también funciona como página web. Ahí el progreso se queda en cada dispositivo y no aparece el panel "Pregúntale a la guía".

- **En el navegador:** abre la página de GitHub Pages del repositorio (`https://<usuario>.github.io/<repositorio>/`), disponible cuando el repositorio es público.
- **Instalada en iPhone (Safari):** abre esa página, toca Compartir (el cuadro con la flecha hacia arriba) y elige "Agregar a pantalla de inicio".
- **Instalada en Android (Chrome):** abre esa página, toca ⋮ y elige "Instalar app" (o "Agregar a pantalla principal").

Ya instalada, ábrela una vez con internet; después funciona sin conexión.

## Ve los puntos sobre el mapa real

La guía no incluye imágenes del juego, pero puedes usar las tuyas:

1. Toma una captura del mapa del juego, lo más alejado que se pueda. Xion, Wasteland y Great Desert tienen mapa.
2. En **Mapa → Fondo propio**, carga la imagen.
3. La guía te dice un lugar: toca dónde está en tu imagen. Si no lo encuentras, sáltalo. Bastan 3; con 6 bien repartidos queda mejor.
4. Toca **Listo**. Si un punto quedó corrido, arrástralo en **Modo edición**.

La imagen se queda en tu dispositivo. En el artifact, la alineación se guarda en tu cuenta: en otro dispositivo solo cargas la misma imagen.

## Idioma y progreso

- **Idioma:** la primera vez, la guía abre en español si tu navegador está en español, y en inglés si no. Cámbialo con **ES / EN**; se recuerda en ese dispositivo.
- **Más → Exportar progreso** descarga o copia un JSON con el formato `{"checked": {"<id>": true}}`, compatible con el "Banco de datos de EVE", el registro del que nació esta guía.
- **Más → Importar progreso** acepta ese formato, pegando el texto o eligiendo el archivo. Une las marcas sin borrar ninguna y traduce los IDs viejos. También sirve para pasar tu progreso de un dispositivo a otro, o al artifact.

## Correcciones y contribuciones

¿Un punto está mal ubicado o falta algo?

- **Puntos del mapa:** activa el **Modo edición** en el mapa y arrastra el punto a su lugar. Es más fácil sobre [tu propia captura](#ve-los-puntos-sobre-el-mapa-real). Luego usa **Exportar correcciones** y adjunta el archivo `correcciones-mapa.json` en un issue. Las correcciones se guardan solo en tu dispositivo hasta que las envías.
- **Datos:** abre un issue con la plantilla "Corrección de datos", en inglés o en español, o un pull request que edite `data/*.json`, siempre con al menos una fuente (URL).
- Antes de enviar un PR, corre `npm run validate` y `npm test`.

Reglas de contenido:
- Los textos de `data/*.json` van en español y su inglés va en `data/i18n/en.json` (`"texto en español": "texto en inglés"`). `npm run validate` dice lo que falta. Si solo escribes uno de los dos, dilo en el PR.
- No copies imágenes, íconos, textos ni coordenadas de otros sitios: léelos y escribe con tus palabras.
- Si las fuentes no coinciden, anótalo en `discrepancia`.
- Lo que no puedas verificar va con `"verificado": false`.

## Desarrollo

Requiere Node 22.12 o más reciente.

```bash
npm install
npm run dev            # servidor de desarrollo
npm run validate       # revisa data/*.json (esquema, IDs únicos, fuentes, coordenadas)
npm test               # pruebas unitarias
npm run build          # dist/ para GitHub Pages (PWA con service worker)
npm run build:single   # dist-single/index.html autocontenido (artifact)
npm run build:claude   # claude/knowledge/*.md y claude/conocimiento/*.md (no los edites a mano)
npm run status         # actualiza la tabla de docs/STATUS.md y docs/STATUS.es.md
npx playwright install chromium && npm run test:e2e   # pruebas en navegador (después de los builds)
node scripts/maps.mjs  # regenera los esquemas SVG desde maps/spec/
```

Estructura:
- `data/`: un JSON por categoría, más regiones, categorías, fuentes y mecánicas, con su JSON Schema en `data/schema/`.
- `maps/spec/` y `maps/*.svg`: los esquemas de cada región (cuadrícula de 1000 × 1000, norte arriba).
- `src/core/`: la lógica sin interfaz (catálogo, progreso, cerca de mí, herramientas del asistente, Llevar a Claude).
- `src/ui/` y `src/claude/`: la interfaz.
- `src/i18n/`: los textos de la interfaz, `es.js` y `en.js`, con las mismas claves. Los de los datos se traducen en `data/i18n/en.json`.

## Fuentes

Cada entrada enlaza sus fuentes. Las principales son [PowerPyx](https://www.powerpyx.com/stellar-blade-all-collectible-locations/), [Game8](https://game8.co/games/Stellar-Blade), [Wand](https://wand.com/maps/stellar-blade/great-desert/checklist), [Game Rant](https://gamerant.com/stellar-blade-all-outfits-costumes-nano-suits-eve-lily-adam-drone/), [la guía de Steam de Iron](https://steamcommunity.com/sharedfiles/filedetails/?id=3518222955), [Sportskeeda](https://www.sportskeeda.com/esports/stellar-blade-all-stellar-tears-locations), [Dexerto](https://dexerto.com/stellar-blade/great-desert-fish-locations-stellar-blade-war-dress-outfit-2986003) y [Eliteguías](https://www.eliteguias.com/trucos/s/stellar-blade.php). La lista completa está en `data/fuentes.json` y en la app, en **Más → Acerca de**.

## Aviso legal y licencias

- Stellar Blade y todo lo relacionado son marcas y propiedad de sus dueños (Shift Up Corporation y Sony Interactive Entertainment). Esta guía es un proyecto de fans, no oficial, sin afiliación ni respaldo de ellos.
- No incluye material del juego: ni logos, ni arte, ni capturas, ni íconos. El ícono de la app y los mapas son dibujos originales.
- **Código:** [Licencia Pública General de GNU](LICENSE), versión 3 o (a tu elección) cualquier versión posterior (`GPL-3.0-or-later`). Puedes usarlo, modificarlo y compartirlo; si distribuyes una versión modificada, debe seguir bajo la GPL y con su código fuente disponible. Copyright (C) 2026 Colaboradores de la Guía 100% Stellar Blade. Se ofrece sin garantía.
- **Datos** (`data/`, `maps/`, `claude/knowledge/` y `claude/conocimiento/`): licencia [CC BY 4.0](LICENSE-DATA.es.md). Puedes reutilizarlos citando la fuente.
