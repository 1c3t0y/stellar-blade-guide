# Guía 100% Stellar Blade

[English](README.md) · **Español**

> **Guía no oficial, sin relación con Shift Up ni Sony.** La hacen fans. No usa logos, arte, capturas ni íconos del juego.

Una guía interactiva, en español y en inglés, para llegar al 100% de Stellar Blade: el juego base, los DLC de NieR:Automata y Goddess of Victory: NIKKE y las actualizaciones gratuitas (Bayonetta incluida).

- **Checklists** por categoría y por región, con buscador, filtros, "Ocultar conseguidos", contadores y barras de progreso.
- **Mapas esquemáticos propios** de cada región, con cada punto marcado como aproximado o confirmado, fondo propio (tu captura del mapa del juego) y modo edición para corregir puntos y agregar pines.
- **"Cerca de mí"**: tocas el mapa o eliges un campamento y te lista lo que te falta alrededor, del más cercano al más lejano.
- **Varias partidas** (primera, NG+, NG++…) con progreso separado; lo que se acumula entre partidas (latas, campamentos, trajes, banco de datos, peces) se cuenta solo.
- **Español e inglés**: el botón **ES / EN** de arriba cambia toda la guía, sin recargar y sin tocar tu progreso.
- **Modo sin spoilers**: eliges hasta qué región vas y se ocultan jefes, regiones y finales posteriores.
- **Asistente con Claude**: el botón "Llevar a Claude" y, en la versión artifact, el panel "Pregúntale a la guía".

Sin backend, sin cuentas, sin anuncios y sin rastreo.

## Qué cubre

Unos 1,260 objetos: 45 trofeos, 130 trajes, 49 latas, 89 campamentos, 20 Beta Cores, 20 Body Cores, 12 exospinas, 15 módulos del Tumbler, 26 módulos del dron, núcleos de arma, 23 contraseñas, 112 documentos, 186 memory sticks, unas 300 cajas, datos de Naytiba, 25 peces en 7 lugares de pesca, 31 fotos de retos, 15 Stellar Tears, 35 misiones secundarias, 28 peticiones del tablón, las misiones de NIKKE y el Boss Challenge, además de los puntos de no retorno, los 3 finales y la barra de Lily.

El estado detallado, con lo que falta y lo que no se pudo verificar, está en [docs/STATUS.es.md](docs/STATUS.es.md).

### Cómo leer los datos

- **Nombres:** objetos, lugares y campamentos en inglés, como aparecen en el juego, con el español al lado. Los trofeos usan su nombre oficial en español (el de España; los latinoamericanos no se pudieron verificar).
- **"Sin verificar":** solo una fuente lo menciona, o las fuentes no coinciden. Cada ficha lo dice y enlaza sus fuentes.
- **"Las fuentes no coinciden":** la ficha explica en qué difieren, en lugar de elegir una versión en silencio.
- **Puntos del mapa:** los dibujé a mano sobre esquemas propios a partir de descripciones de texto. Por eso son aproximados. En las regiones lineales (sin mapa en el juego), el esquema es una ruta: sigue el orden del recorrido, no la geografía.

## Úsala

La primera vez, la guía abre en español si tu navegador está en español, y en inglés si no. Cámbialo con **ES / EN**; se recuerda en ese dispositivo.

### En el navegador

Abre la página de GitHub Pages del repositorio (`https://<usuario>.github.io/<repositorio>/`), disponible cuando el repositorio es público. Tu progreso se guarda en ese navegador.

### Instálala en el celular (funciona sin internet)

**iPhone (Safari):**
1. Abre la guía en Safari.
2. Toca el botón Compartir (el cuadro con la flecha hacia arriba).
3. Elige "Agregar a pantalla de inicio" y toca "Agregar".
4. Ábrela una vez con internet; después funciona sin conexión.

**Android (Chrome):**
1. Abre la guía en Chrome.
2. Toca el menú ⋮ y elige "Instalar app" (o "Agregar a pantalla principal").
3. Confirma. Ábrela una vez con internet; después funciona sin conexión.

Tu progreso vive en ese dispositivo. Para pasarlo a otro, usa **Más → Exportar progreso** y luego **Más → Importar progreso** en el otro.

### Guardar, exportar e importar

- El progreso se guarda solo, en el navegador.
- **Exportar** descarga o copia un JSON con el formato `{"checked": {"<id>": true}}`, compatible con el Banco de datos de EVE.
- **Importar** acepta ese formato pegando el texto o eligiendo el archivo. Une las marcas sin borrar ninguna y traduce los IDs viejos.

## Usa la guía con Claude

Hay tres formas, de la más simple a la más completa.

### 1. Botón "Llevar a Claude" (en todas las versiones)

1. En la guía, elige en "Cerca" o en el mapa dónde estás (campamento o punto).
2. Toca **Llevar a Claude**, escribe tu pregunta y elige **Copiar y abrir Claude**.
3. Se abre claude.ai con el texto: tu partida, dónde estás, lo que te falta cerca con sus IDs y tu pregunta. Si el chat aparece vacío, pega el texto, que ya quedó copiado.

### 2. Un proyecto de Claude con el kit de esta guía

1. En claude.ai, crea un **Proyecto** (por ejemplo, "Stellar Blade 100%").
2. Dale el conocimiento, con una de estas dos opciones:
   - Conecta este repositorio con la **integración de GitHub** del proyecto y elige la carpeta `claude/conocimiento/`.
   - O sube a mano los archivos de [`claude/conocimiento/`](claude/conocimiento/): uno por región, `general.md` y `mecanicas.md`. Los de inglés están en `claude/knowledge/`.
3. Copia el bloque de instrucciones de [`claude/PROJECT-INSTRUCTIONS.es.md`](claude/PROJECT-INSTRUCTIONS.es.md) en las instrucciones del proyecto.
4. Comparte tu progreso en cada chat, con lo que prefieras:
   - el texto de **Llevar a Claude**;
   - el enlace de tu artifact (opción 3);
   - el JSON exportado.

Los archivos de conocimiento se generan con `npm run build:claude` a partir de `data/`. No los edites a mano.

### 3. La guía como artifact de Claude, con el asistente adentro

La versión de un solo archivo (`dist-single/index.html`) no pide nada a internet y funciona como artifact de Claude:

1. Descarga `index.html` de los artefactos del flujo de GitHub Actions, o genéralo con `npm run build:single`.
2. Abre un chat en claude.ai, sube el archivo y pide: *"Publica este archivo como artifact con las capacidades `db`, `user`, `sample` y `downloads`."*
3. Abre el artifact:
   - Tu progreso se guarda en tu cuenta, en `data/users/<tu id>/progress`, con el mismo formato que el Banco de datos de EVE.
   - Aparece el panel **Pregúntale a la guía**. La primera vez, Claude te pide permiso.
4. Comparte el enlace del artifact en tus chats o en tu proyecto para que Claude pueda leer tu progreso y marcar lo que consigas.

El asistente no tiene búsqueda web: responde con los datos de la guía y tu progreso. Antes de guardar cualquier cambio te pide confirmación, y lo que mencione lo puedes abrir con "Ver en el mapa". Si algo no está en los datos, te sugiere "Llevar a Claude".

## Correcciones y contribuciones

¿Un punto está mal ubicado o falta algo?

- **Puntos del mapa:** activa el **Modo edición** en el mapa y arrastra el punto a su lugar. Si quieres, carga como fondo una captura del mapa del juego. Luego usa **Exportar correcciones** y adjunta el archivo `correcciones-mapa.json` en un issue. Las correcciones se guardan solo en tu dispositivo hasta que las envías.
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
npm run build:claude   # claude/knowledge/*.md y claude/conocimiento/*.md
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
