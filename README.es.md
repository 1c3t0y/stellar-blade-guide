# Guía 100% Stellar Blade

[English](README.md) · **Español**

> **Guía no oficial, sin relación con Shift Up ni Sony.** La hacen fans. No usa logos, arte, capturas ni íconos del juego.

Una guía interactiva, en español y en inglés, para llegar al 100% de Stellar Blade: el juego base, los DLC de NieR:Automata y Goddess of Victory: NIKKE y las actualizaciones gratuitas (Bayonetta incluida).

- **Hecha para usarse con Claude**: un proyecto que conoce toda la guía, y la guía como artifact, con tu progreso en tu cuenta y un asistente adentro. [Prepárala](#úsala-en-claude-recomendado).
- **Checklists** por categoría y por región, con buscador, filtros, "Ocultar conseguidos", contadores y barras de progreso.
- **Mapas esquemáticos propios** de cada región, con cada punto marcado como aproximado o confirmado, modo edición para corregir puntos y agregar pines, y la opción de ver los puntos encima de tu propia captura del mapa del juego.
- **"Cerca de mí"**: tocas el mapa o eliges un campamento y te lista lo que te falta alrededor, del más cercano al más lejano.
- **Varias partidas** (primera, NG+, NG++…) con progreso separado; lo que se acumula entre partidas (latas, campamentos, trajes, banco de datos, peces, Stellar Tears y Bone-Wrenches) se cuenta solo.
- **Variantes de trajes:** de cada cofre, tienda o misión sale un traje por partida (base → NG+ → NG++). La guía calcula con tus partidas cuál te toca y solo te sugiere ese. Si toda tu historia está en una sola partida NG+, te pregunta qué trajes conseguiste antes y los pasa a una «Primera partida».
- **Pantalla de inicio** al abrir la guía: tu avance, lo último que marcaste, dónde te quedaste y qué te falta por ahí, con un botón para seguir donde te quedaste. Tiene su pestaña fija, **Inicio**; también se llega tocando el título de la guía.
- **Perfiles de seguimiento**: cada partida sigue un perfil. La guía trae Todo (100%), Platino, Todos los trajes y Banco de datos de EVE, y puedes crear los tuyos con nombre, descripción y las categorías que quieras, o hacer tu versión de uno de la guía. La Lista, el Mapa, Cerca, el Progreso, el Inicio y Claude muestran solo lo que incluye el perfil.
- **Español e inglés**: el botón **ES / EN** de arriba cambia toda la guía, sin recargar y sin tocar tu progreso.
- **Modo sin spoilers**: eliges hasta qué región vas y se ocultan jefes, regiones y finales posteriores.

Sin backend, sin anuncios y sin rastreo. También funciona [sin Claude](#otras-formas-computadora-y-celular), en computadora o celular.

## Úsala en Claude (recomendado)

Se preparan dos cosas, una sola vez: un **proyecto**, para que Claude conozca la guía, y el **artifact**, que es la guía misma con sus mapas, tu progreso y un asistente. Cada uno funciona también sin el otro. Después puedes abrir los dos en Claude web, en la app de escritorio y en la del celular.

### 1. Descarga dos archivos

Están en la carpeta [`descargas`](https://github.com/1c3t0y/stellar-blade-guide/tree/main/descargas) del repositorio:

- [`conocimiento.zip`](https://github.com/1c3t0y/stellar-blade-guide/raw/main/descargas/conocimiento.zip): lo que Claude necesita saber de la guía. El enlace lo descarga directo. Descomprímelo: son 12 archivos `.md`.
- [`index.html`](https://github.com/1c3t0y/stellar-blade-guide/blob/main/descargas/index.html): la guía completa en un solo archivo. Al abrir el enlace, toca el botón de descarga (la flecha hacia abajo, *Download raw file*), arriba a la derecha. No hay que descomprimirlo.

Son los mismos archivos que trae cada [Release](https://github.com/1c3t0y/stellar-blade-guide/releases/latest), por si prefieres bajarlos de ahí. No necesitas cuenta de GitHub ni clonar nada. Mientras el repositorio sea privado, solo quien tenga acceso puede descargarlos.

### 2. Crea el proyecto

Hazlo en la computadora, en [claude.ai/projects](https://claude.ai/projects) → **New project**. Claude tiene dos tipos de proyecto y la pantalla cambia según cuál te toque:

| | Proyecto nuevo (beta) | Proyecto clásico |
|---|---|---|
| **Cómo lo reconoces** | Tiene una pestaña **Context** | Tiene la sección **Project knowledge** a la derecha |
| **Dónde van los 12 archivos** | **Context** → **Add context** | **+** de Project knowledge → sube los archivos |
| **Dónde van las instrucciones** | Engrane del proyecto → **Project settings → Memory → Project instructions** | **Set project instructions** → **Save instructions** |

Si al crearlo ves el interruptor **Project coordinator**, apagarlo crea un proyecto clásico. Según la [documentación de Claude](https://code.claude.com/docs/en/claude-projects), los proyectos nuevos gastan tu plan más rápido.

Las instrucciones son el bloque gris de [`claude/PROJECT-INSTRUCTIONS.es.md`](claude/PROJECT-INSTRUCTIONS.es.md). GitHub tiene un botón para copiarlo en su esquina.

**Compruébalo:** abre un chat en el proyecto y pregunta *"¿Dónde está Ocean String?"*. Debe mencionar el Rotten Labyrinth.

Agrega un solo idioma: `knowledge.zip`, en inglés, tiene el mismo contenido. Si prefieres sincronizar desde GitHub en lugar de subir archivos, conecta este repositorio y elige la carpeta `claude/conocimiento/` (necesitas instalar la app de Claude en GitHub).

### 3. Publica la guía como artifact

Guardar tu progreso en un artifact pide un plan de pago de Claude.

1. Sube **solo `index.html`** a un chat normal de Claude, sin el zip, y pide: *"Publica este archivo tal como está, como artifact con las capacidades `db`, `user`, `sample` y `downloads`."*
2. Abre el artifact. Empieza privado: solo tú lo ves.
3. **Si ya tenías progreso en otro lado:**
   - **Es de tu primera partida y ahora empiezas NG+:** con «Primera partida» en uso (es la que trae la guía), impórtalo en **Más → Importar progreso**. Después crea la NG+ en **Más → Tus partidas → Agregar una partida**, con el tipo NG+. Así la guía sabe qué conseguiste antes y qué traje te toca en cada cofre.
   - **Es de la partida que juegas ahora:** crea o elige esa partida en **Más → Tus partidas** y luego importa. Si es NG+ o posterior, la guía te pregunta si las marcas son de esa partida o de una anterior.

   En la guía, **Más → Tus partidas → ¿Ya jugaste tu primera partida sin la guía?** lo explica paso a paso.

El progreso se guarda en tu cuenta, en `data/users/<tu id>/progress`. Si el chat no puede publicar el archivo, pide lo mismo en [Claude Code](https://code.claude.com/docs/en/artifacts), desde la carpeta donde lo tengas.

### 4. Mientras juegas

- **En el chat del proyecto:** di dónde estás o qué acabas de conseguir: *"Estoy en el Oasis del Great Desert, ¿qué me falta cerca?"*. Comparte el enlace del artifact para que Claude revise tu progreso y marque lo que consigas.
- **Si ese chat no puede abrir el artifact:** en la guía, elige dónde estás en "Cerca" o en el mapa, toca **Llevar a Claude**, luego **Solo copiar**, y pega el texto en el chat del proyecto. Trae tu partida, dónde estás y lo que te falta cerca, con sus IDs.
- **Dentro del artifact:** la guía abre en la pestaña **Claude**. Elige dónde estás y toca una de las preguntas sugeridas o escribe la tuya. También puedes preguntar desde las otras pestañas con **Pregúntale a la guía**, desde la ficha de un objeto o desde "Cerca". La primera vez, Claude te pide permiso, y cuenta para el uso de tu plan. Este asistente no tiene búsqueda web: responde con los datos de la guía y tu progreso, y te pide confirmación antes de guardar cualquier cambio.

**Sin preparar nada:** en cualquier versión de la guía, **Llevar a Claude → Copiar y abrir Claude** (en la web, está en la pestaña **Claude**) abre un chat nuevo con ese texto (dentro del artifact, después toca **Abrir Claude**). Si el chat aparece vacío, pégalo, que ya quedó copiado.

### 5. Compártela

Hay dos formas, y no dan lo mismo:

| | Compartir tu artifact | Que cada quien publique su copia |
|---|---|---|
| **Ver la guía** (listas, mapas, fichas) | Sí | Sí |
| **Guardar su progreso** | No | Sí, en su cuenta |
| **Usar el asistente** | Probablemente no | Sí, con su plan |
| **Qué necesita** | Solo el enlace | Un plan de pago de Claude y unos minutos |

**Para compartir tu artifact:**
1. Ábrelo en Claude web o en la app de escritorio. Desde las apps del celular no se puede cambiar con quién se comparte.
2. Toca **Share** y, en **Who has access**, elige **Anyone with the link**.
3. Copia el enlace y mándalo.

Para dejar de compartirla, vuelve a **Share** y elige **Only you**.

**Lo que pasa con tu enlace,** según la [ayuda de Claude](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts) y las reglas de datos de los artifacts:
- **Tu progreso no lo ve nadie.** Lo de cada persona en `data/users/<id>/` es privado, incluso para quien publicó el artifact.
- **No pueden guardar su progreso:** quien solo ve un artifact puede leer los datos, pero no escribirlos.
- **El asistente probablemente no les funcione.** La ayuda dice que las partes que usan Claude no funcionan para quien abre el enlace desde fuera de tu organización, y en un plan personal eso es cualquiera menos tú. Otra página de la ayuda dice que cada quien lo usa con su cuenta. No lo he probado.

**Para que la usen completa,** que cada quien siga los pasos 1 a 3 con los archivos de la carpeta `descargas`. Su progreso y el tuyo nunca se mezclan.

### 6. Cuando salga una versión nueva

1. Antes, por si acaso, guarda un respaldo con **Más → Exportar todas las partidas**.
2. Descarga el [`index.html`](https://github.com/1c3t0y/stellar-blade-guide/blob/main/descargas/index.html) de la carpeta `descargas` (botón de descarga, arriba a la derecha).
3. Súbelo a un chat de Claude y pide: *"Publica este archivo como versión nueva de mi artifact <enlace de tu artifact>, sin cambiar sus capacidades."* Si ese chat no puede, pídelo en [Claude Code](https://code.claude.com/docs/en/artifacts).
4. El enlace es el mismo y lo que ya guardaste se conserva.
5. Si lo compartiste, quien tenga tu enlace sigue viendo la versión anterior hasta que, en **Share**, pases la versión compartida a la nueva.

## Qué cubre

Unos 1,260 objetos: 45 trofeos, 130 trajes, 49 latas, 90 campamentos (89 para el trofeo, más Xion Helipad), 20 Beta Cores, 20 Body Cores, 12 exospinas, 15 módulos del Tumbler, 26 módulos del dron, núcleos de arma, 23 contraseñas, 112 documentos, 186 memory sticks, unas 300 cajas, datos de Naytiba, 25 peces en 7 lugares de pesca, 31 fotos de retos, 15 Stellar Tears, 35 misiones secundarias, 28 peticiones del tablón, las misiones de NIKKE y el Boss Challenge, además de los puntos de no retorno, los 3 finales y la barra de Lily.

El estado detallado, con lo que falta y lo que no se pudo verificar, está en [docs/STATUS.es.md](docs/STATUS.es.md).

### Cómo leer los datos

- **Nombres:** objetos, lugares y campamentos en inglés, como aparecen en el juego, con el español al lado. Los trofeos usan su nombre oficial en español (el de España; los latinoamericanos no se pudieron verificar).
- **"Sin verificar":** solo una fuente lo menciona, o las fuentes no coinciden. Cada ficha lo dice y enlaza sus fuentes.
- **"Las fuentes no coinciden":** la ficha explica en qué difieren, en lugar de elegir una versión en silencio.
- **Puntos del mapa:** son aproximados. En Great Desert, Wasteland y Xion, el esquema sigue la forma del mapa del juego (un contorno propio, simplificado a partir de capturas), los campamentos, varios lugares y los objetos que se pudieron emparejar usan las coordenadas del mapa interactivo de [Wand](https://wand.com/maps/stellar-blade/great-desert), convertidas al esquema, y el resto de los puntos va junto a su campamento. En las demás regiones, los dibujé a mano sobre esquemas propios a partir de descripciones de texto. En las regiones lineales (sin mapa en el juego), el esquema es una ruta: sigue el orden del recorrido, no la geografía.

## Otras formas: computadora y celular

Sin Claude, la guía también funciona como página web. Ahí el progreso se queda en cada dispositivo y no aparece el panel "Pregúntale a la guía".

- **En el navegador:** abre https://1c3t0y.github.io/stellar-blade-guide/ (en un fork, `https://<usuario>.github.io/<repositorio>/`, si el repositorio es público).
- **Instalada en iPhone (Safari):** abre esa página, toca Compartir (el cuadro con la flecha hacia arriba) y elige "Agregar a pantalla de inicio".
- **Instalada en Android (Chrome):** abre esa página, toca ⋮ y elige "Instalar app" (o "Agregar a pantalla principal").

Ya instalada, ábrela una vez con internet; después funciona sin conexión.

## Ve los puntos sobre el mapa real

La guía no incluye imágenes del juego, pero puedes usar las tuyas. Xion, Wasteland y Great Desert tienen mapa en el juego.

1. Toma una captura del mapa del juego, lo más alejado que se pueda. Para pasarla del PS5 a tu celular o computadora, tienes dos opciones:
   - activa la subida automática en los ajustes de capturas del PS5 y descárgala desde la [PlayStation App](https://www.playstation.com/en-us/support/games/ps5-game-captures-ps-app/), que la guarda 14 días;
   - o cópiala a una USB desde la [galería de medios](https://www.playstation.com/en-us/support/games/ps5-media-gallery-view-screenshots/).
2. En **Mapa → Fondo propio**, cárgala. Los puntos aparecen encima de inmediato, aproximados. Los esquemas de estas tres regiones siguen la forma del mapa del juego, así que si tu captura muestra el mapa completo y poco más, los campamentos caen casi en su lugar desde el principio.
3. **Opcional:** si tu captura tiene bordes o menús, toca **Acomodar puntos → Marcar el área del mapa** y toca dos esquinas del mapa.
4. **Mientras juegas:** cuando reconozcas un campamento en tu imagen, acomódalo. Puedes hacerlo de dos formas:
   - en **Acomodar puntos**, elígelo y toca dónde está;
   - en **Modo edición**, arrastra su punto.

   Cada campamento corrige también los puntos cercanos. La lista muestra primero los que ya activaste, porque son los que tu mapa enseña.

Con 3 o 4 campamentos acomodados cerca de donde andas, esa zona queda bastante bien.

**Si mueves algo sin querer,** toca **Deshacer**, arriba a la derecha del mapa. Revierte los cambios de puntos uno por uno mientras sigas en esa región. En **Modo edición**, la ficha de un punto movido también tiene **Volver a la posición de la guía**.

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
- No copies imágenes, íconos ni textos de otros sitios: léelos y escribe con tus palabras. Las coordenadas de otros mapas sí se pueden usar para ubicar puntos; anota la fuente.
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

Para sacar una versión: corre `npm run descargas` y haz commit de la carpeta `descargas/` (la integración continua falla si quedó desactualizada). Después sube una etiqueta de versión, `git tag v1.1.0 && git push origin v1.1.0`, y el flujo `.github/workflows/release.yml` publica esos mismos archivos como Release.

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
