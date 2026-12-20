# Estado de la guía

[English](STATUS.md) · **Español**

Guía no oficial, sin relación con Shift Up ni Sony.

Este archivo lleva el plan por fases, el inventario de lo que cubre la guía y el estado real de los datos. La tabla de la sección "Estado de los datos" la genera `npm run status` a partir de `data/*.json`; no se edita a mano.

## Definiciones

- **Con ubicación:** la entrada tiene un punto en el mapa esquemático de su región (`pos`). Todos los puntos empiezan como `aprox`: los coloqué a mano sobre un esquema propio a partir de descripciones de texto, o a ojo sobre capturas del mapa. Un punto pasa a `confirmada` solo cuando alguien lo corrige contra el juego y la corrección entra al repositorio.
- **Verificada:** al menos dos fuentes independientes (de autores distintos) mencionan el objeto con ese nombre en esa región, y ninguna lo contradice. El cruce es por nombre; los pasos de "cómo llegar" se escriben con palabras propias a partir de una de ellas. Si solo hay una fuente, o si las fuentes no coinciden, la entrada se muestra como "sin verificar", aunque tenga su URL.
- **Nombre en español:** los trofeos usan el nombre oficial de España (Eliteguías). En los trajes, `nombre_es_oficial` viene de la versión anterior de esta guía y no lo pude comprobar contra el juego.
- **Discrepancia:** cuando las fuentes no coinciden, la entrada lo dice en el campo `discrepancia`, sin elegir una versión en silencio.

## Plan por fases

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Esqueleto: Vite + JS sin framework, Leaflet 1.9.4, PWA (manifest + service worker), build de un solo archivo, perfiles, guardado local, importar/exportar, datos que ya existían (130 trajes, 49 latas, 15 Stellar Tears, 31 fotos, trofeos) | hecha |
| 2 | Great Desert completo: 20 campamentos, 67 cajas, 52 memory sticks, 19 documentos, 5 contraseñas, 16 latas, cores, módulos, trajes, 7 Stellar Tears, 10 fotos de Pisces, pesca del Oasis, esquema SVG del desierto, "Cerca de mí" | hecha |
| 3 | Asistente con Claude: kit `claude/` (instrucciones de proyecto y del asistente, `npm run build:claude`), botón "Llevar a Claude", panel "Pregúntale a la guía" con `sample` y herramientas | hecha |
| 4 | Resto de regiones y categorías: Eidos 7, Xion, Wasteland, Altess Levoire, Matrix 11, Abyss Levoire, Eidos 9, Spire 4 y zona final; pesca, misiones, peticiones, DLC (Emil, Volt, Scarlet), Boss Challenge | hecha (Boss Challenge parcial) |
| 5 | Trofeos (45), puntos de no retorno, los 3 finales, barra de Lily, modo sin spoilers | hecha |
| 6 | Pulido: accesibilidad, rendimiento, README, licencias, GitHub Actions, pruebas | hecha |

Al cerrar cada fase: prueba en navegador a 390 px y en escritorio sin errores en consola, `npm run validate`, importación de un progreso en el formato anterior y prueba del asistente con un `sample` simulado.

## Inventario: lo que va a cubrir la guía

Conteos esperados por región y categoría según el desglose de PowerPyx (1003 coleccionables). La "zona final" junta lo que PowerPyx deja dentro de Xion ("Endgame Section") y de Wasteland ("Final Area"): se juega después del segundo punto de no retorno.

| Región | Campamentos | Cajas | Memory sticks | Documentos | Contraseñas | Latas | Body Cores | Beta Cores | Mód. Tumbler | Mód. dron | Núcleos de arma | Trajes (cofre) | Exospinas | Datos de Naytiba | Total PowerPyx |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Eidos 7 | 14 | 43 | 34 | 7 | 6 | 3 | 5 | 5 | 4 | 3 | 3 | 3 | 3 | 15 | 148 |
| Xion | 0 | 10 | 5 | 46 | 1 | 8 | 1 | 0 | 0 | 0 | 1* | 13 | 0 | 2* | 87 |
| Wasteland | 13 (2*) | 57 | 37 | 15 | 4 | 15 | 3 | 4 | 1 | 4 | 4 (1*) | 5 | 3 | 17 (4*) | 178 |
| Altess Levoire | 5 | 7 | 0 | 6 | 1 | 0 | 0 | 0 | 1 | 2 | 1 | 0 | 0 | 2 | 25 |
| Matrix 11 | 11 | 41 | 23 | 6 | 4 | 3 | 4 | 4 | 4 | 6 | 3 | 3 | 3 | 10 | 125 |
| Great Desert | 20 | 67 | 52 | 19 | 5 | 16 | 3 | 3 | 1 | 3 | 3 | 4 | 2 | 4 | 199 |
| Abyss Levoire | 7 | 11 | 0 | 5 | 0 | 0 | 0 | 0 | 1 | 2 | 1 | 1 | 0 | 0 | 28 |
| Eidos 9 | 6 | 24 | 7 | 4 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 3 | 0 | 1 | 48 |
| Spire 4 | 13 | 39 | 28 | 2 | 2 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 1 | 13 | 122 |
| **Total** | **89** | **299** | **186** | **110 (112)** | **23** | **49** | **20** | **20** | **15** | **25** | **20 (21)** | **35 (+5 premios)** | **12** | **64 (67)** | **1003** |

\* Bloqueado hasta la zona final. Entre paréntesis, el total global que da PowerPyx cuando no cuadra con la suma de sus páginas por región; la guía muestra esas diferencias como discrepancias.

Además de los coleccionables, la guía cubre estas categorías, que no dependen de una sola región:

| Categoría | Cuántos | Dónde se reparten |
|---|---|---|
| Trofeos | 45 (43 del juego base + 2 de NG+) | Global, con "se puede perder" y "en qué partida conviene" |
| Puntos de no retorno | 2 | Al terminar Abyss Levoire; al terminar Spire 4 |
| Finales | 3 | Making New Memories, Regreso a la Colonia, Costo de los recuerdos perdidos |
| Trajes (todas las fuentes) | 130 de partida | Base, NG+, NG++, DLC, parches, colaboraciones; cofre, tienda o misión y contraseña |
| Stellar Tears (DLC NieR) | 15 | 8 Wasteland, 7 Great Desert; tienda de Emil |
| Bone-Wrenches (DLC NIKKE) | 5 misiones × 2 | Peticiones de Scarlet y Volt; tienda de Volt (Wasteland) |
| Boss Challenge | 19 jefes | Dificultades, presets y recompensas |
| Pesca | 25 especies en 7 lugares | Oasis (Great Desert), camino de Xion a Wasteland, cueva y Plant (Wasteland), reloj y alcantarilla (Eidos 7), Atelier (Eidos 9); premios de Clyde |
| Retos de fotos | 4 retos, 31 fotos | Xion (1 + 10), Wasteland (10), Great Desert (10) |
| Misiones secundarias y peticiones | 35 misiones, 27 peticiones + Strange Signal | Qué desbloquean y si suben la barra de Lily |
| Barra de Lily | 1 mecánica | Qué la sube y cómo saber el porcentaje |
| Equipo (Gear) | no cubierto | Las fuentes consultadas no ubican el equipo en puntos concretos; queda fuera por ahora |

## Estado de los datos

<!-- STATUS:START -->
Cada celda: **objetos / con ubicación / verificados**. Generado el 2026-12-09.

| Región | Trajes | Latas | Campamentos | Beta Cores | Body Cores | Peces | Stellar Tears | Bone-Wrenches | Misiones secundarias | Peticiones del tablón | Contraseñas | Retos de fotos | Exospinas | Módulos del Tumbler | Módulos del dron | Núcleos de arma | Documentos | Memory sticks | Datos de Naytiba | Cajas | Boss Challenge | Trofeos | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Eidos 7 | 9 / 6 / 9 | 3 / 3 / 3 | 14 / 14 / 0 | 5 / 5 / 0 | 5 / 5 / 0 | 2 / 2 / 2 | · | · | 5 / 0 / 5 | 4 / 3 / 4 | 6 / 6 / 0 | · | 3 / 3 / 0 | 4 / 4 / 0 | 3 / 3 / 0 | 3 / 3 / 0 | 7 / 6 / 6 | 34 / 34 / 33 | 15 / 15 / 14 | 43 / 43 / 0 | · | 4 / 0 / 4 | 169 / 155 / 80 |
| Xion | 34 / 26 / 32 | 8 / 8 / 8 | · | · | 1 / 0 / 0 | 7 / 7 / 7 | · | · | 12 / 12 / 12 | 9 / 7 / 9 | 1 / 1 / 0 | 11 / 11 / 10 | · | · | · | · | 48 / 47 / 27 | 5 / 5 / 0 | · | 10 / 10 / 0 | · | · | 146 / 134 / 105 |
| Wasteland | 21 / 16 / 21 | 15 / 15 / 15 | 11 / 11 / 0 | 4 / 4 / 0 | 3 / 3 / 0 | 5 / 5 / 5 | 8 / 8 / 8 | 5 / 5 / 5 | 9 / 7 / 9 | 8 / 7 / 8 | 4 / 4 / 0 | 10 / 10 / 10 | 3 / 3 / 0 | 1 / 1 / 0 | 4 / 4 / 0 | 3 / 3 / 0 | 15 / 14 / 11 | 37 / 37 / 36 | 13 / 13 / 12 | 59 / 57 / 0 | · | 1 / 0 / 1 | 239 / 227 / 141 |
| Altess Levoire | · | · | 5 / 5 / 0 | · | · | · | · | · | · | · | 1 / 1 / 0 | · | · | 1 / 1 / 0 | 2 / 2 / 0 | 1 / 1 / 0 | 6 / 6 / 0 | · | 2 / 2 / 0 | 7 / 7 / 0 | · | 1 / 0 / 1 | 26 / 25 / 1 |
| Matrix 11 | 10 / 8 / 10 | 3 / 3 / 3 | 11 / 11 / 0 | 4 / 4 / 0 | 4 / 4 / 0 | · | · | · | · | 2 / 1 / 2 | 4 / 4 / 0 | · | 3 / 3 / 0 | 4 / 4 / 0 | 6 / 6 / 0 | 3 / 3 / 0 | 6 / 6 / 5 | 23 / 23 / 18 | 10 / 10 / 10 | 41 / 41 / 0 | · | 3 / 0 / 3 | 137 / 131 / 51 |
| Great Desert | 16 / 15 / 14 | 16 / 16 / 15 | 20 / 20 / 19 | 3 / 3 / 2 | 3 / 3 / 3 | 11 / 11 / 11 | 7 / 7 / 7 | · | 9 / 9 / 9 | 5 / 4 / 5 | 5 / 5 / 4 | 10 / 10 / 10 | 2 / 2 / 0 | 1 / 1 / 1 | 4 / 4 / 2 | 3 / 3 / 0 | 19 / 19 / 17 | 52 / 52 / 50 | 4 / 4 / 4 | 70 / 70 / 0 | · | 2 / 0 / 2 | 262 / 258 / 175 |
| Abyss Levoire | 3 / 1 / 3 | · | 7 / 7 / 0 | · | · | · | · | · | · | · | · | · | · | 1 / 1 / 0 | 2 / 2 / 0 | 1 / 1 / 0 | 5 / 5 / 4 | · | · | 11 / 11 / 0 | · | 1 / 0 / 1 | 31 / 28 / 8 |
| Eidos 9 | 9 / 5 / 9 | · | 6 / 6 / 0 | · | · | · | · | · | · | · | · | · | · | · | 2 / 2 / 0 | 1 / 1 / 0 | 4 / 4 / 4 | 7 / 7 / 6 | 1 / 1 / 1 | 25 / 25 / 0 | · | · | 55 / 51 / 20 |
| Spire 4 | 8 / 6 / 8 | 4 / 4 / 4 | 13 / 13 / 0 | 4 / 4 / 0 | 4 / 4 / 0 | · | · | · | · | · | 2 / 2 / 0 | · | 1 / 1 / 0 | 3 / 3 / 0 | 3 / 3 / 0 | 3 / 3 / 0 | 2 / 2 / 0 | 28 / 28 / 0 | 13 / 13 / 9 | 39 / 39 / 0 | · | 3 / 0 / 3 | 130 / 125 / 24 |
| Zona final | · | · | 2 / 0 / 0 | · | · | · | · | · | · | · | · | · | · | · | · | 2 / 0 / 0 | · | · | 6 / 0 / 3 | · | · | 4 / 0 / 4 | 14 / 0 / 7 |
| General (sin región) | 20 / 0 / 15 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 4 / 0 / 3 | 26 / 0 / 26 | 50 / 0 / 44 |
| **Total** | **130 / 83 / 121** | **49 / 49 / 48** | **89 / 87 / 19** | **20 / 20 / 2** | **20 / 19 / 3** | **25 / 25 / 25** | **15 / 15 / 15** | **5 / 5 / 5** | **35 / 28 / 35** | **28 / 22 / 28** | **23 / 23 / 4** | **31 / 31 / 30** | **12 / 12 / 0** | **15 / 15 / 1** | **26 / 26 / 2** | **20 / 18 / 0** | **112 / 109 / 74** | **186 / 186 / 143** | **64 / 58 / 53** | **305 / 303 / 0** | **4 / 0 / 3** | **45 / 0 / 45** | **1259 / 1134 / 656** |

- Objetos con fuentes que no coinciden (campo `discrepancia`): 24.
- Objetos sin verificar (una sola fuente o sin cruce): 603.
<!-- STATUS:END -->

## Decisiones

- **Coordenadas:** hasta el 2026-12-08 no se usaban coordenadas de otros sitios (Wand y MapGenie las traen en sus datos). Desde el 2026-12-09, por decisión del dueño del repositorio, sí se pueden usar para ubicar puntos, anotando la fuente. Sigue sin copiarse ninguna imagen, ícono ni texto. El jugador puede corregir cualquier punto con su propio fondo y el modo edición.
- **Great Desert, Wasteland y Xion siguen el mapa del juego** (decisión del dueño del repositorio, 2026-12-08). El contorno de cada esquema es propio: se sacó y simplificó de capturas del mapa del juego que tomó el propio dueño, y las capturas no están en el repositorio. Desde el 2026-12-09, los campamentos, varios lugares (entradas, salidas, lugares de pesca, el tablón y las tiendas de Xion) y los objetos que se pudieron emparejar vienen del mapa interactivo de Wand: sus coordenadas (longitud y latitud en Web Mercator) se convierten a cada esquema con una transformación afín ajustada con puntos conocidos (error medio de 0.3 a 3 unidades de 1000). Se emparejaron por nombre las latas, los memory sticks, los documentos, las fotos, las misiones, los Naytiba y los lugares de pesca; las contraseñas, por su código (Wand escribe los símbolos con letras latinas); y las cajas, los cores y las Stellar Tears, solo cuando el punto de Wand más cercano era claramente el único candidato. Esos objetos llevan la fuente `wand-gd`, `wand-wl` o `wand-xion`. El resto de los puntos se movió junto con su campamento. Los puntos que quedaban justo fuera del contorno simplificado se metieron unas unidades. En `maps/spec/*.json`, `area` es el rectángulo del esquema que cubre una captura completa del mapa: con eso, una captura así queda alineada desde el principio.
- **Nombres de trofeos:** la única lista oficial en español que pude leer es la de España (Eliteguías: "Vuelta a la Colonia", "Coste de los recuerdos perdidos", "Técnica minuciosa"). Los nombres latinoamericanos que usaba la versión anterior de esta guía ("Regreso a la Colonia", "Costo de los recuerdos perdidos") no los pude verificar. Cada trofeo guarda los dos y los IDs viejos quedan como alias, para que el progreso anterior se importe sin perder marcas.
- **Zona final:** es una región propia en la guía, aunque PowerPyx la cuente dentro de Xion y Wasteland.
- **IDs de peces y contraseñas:** los peces usan `p-<slug del nombre en inglés>`, como el Banco de datos de EVE. Las contraseñas, que usaban `p-`, pasaron a `pw-`. Los IDs anteriores (`fi-…` y `p-gd-1`, etc.) quedan como alias y se traducen al importar y al cargar el progreso guardado.
- **Peces en varias regiones:** un pez cuenta en cada región donde se pesca, así que en la tabla de Progreso las regiones no suman 25. En la tabla de este archivo cada pez va solo en la región de su mejor lugar.
- **Idiomas:** el repositorio está documentado en inglés y en español. La app también, con el botón ES / EN. Los datos se escriben en español y se traducen con `data/i18n/en.json`; los nombres en inglés son los del juego. El texto en inglés es traducción del español de esta guía, no copia de otros sitios.

## Qué quedó sin verificar o pendiente

- **Cajas (≈300), núcleos de arma, la mayoría de módulos, cores y exospinas:** solo PowerPyx los describe uno por uno. Tienen fuente y punto, pero se muestran como "sin verificar".
- **Campamentos de las regiones lineales** (Eidos 7, Altess Levoire, Matrix 11, Abyss Levoire, Eidos 9 y Spire 4): las fuentes no dan su nombre en el juego, así que van con el número de PowerPyx ("Eidos 7 Camp #3"). En el Great Desert y en Wasteland sí tienen nombre (cruce de PowerPyx, Game8 y Wand). En el desierto, los números 2, 3 y 4 podrían estar intercambiados; en Wasteland, los números 1 y 2.
- **Nombres de trofeos en español latinoamericano:** sin verificar. Se usa el nombre de España (Eliteguías) y el de la versión anterior queda como alternativo.
- **`nombre_es_oficial` de los trajes:** viene de la versión anterior de esta guía y no se pudo comprobar contra el juego.
- **Lugares de pesca con una sola guía:** la alcantarilla de Eidos 7 (solo GamesRadar, y solo para Channel Catfish) y los que la ficha de cada pez marca como "1 de 4 guías".
- **Boss Challenge:** ninguna fuente legible da la lista completa de los 19 jefes; la guía lista los retos con premio verificado y una lista parcial de jefes.
- **Códigos de las Stellar Tears:** la ubicación está verificada con Sportskeeda, pero el código de cada una solo viene de la versión anterior de esta guía.
- **Sin punto en el mapa:** la entrada a Matrix 11 en el Great Desert, la biblioteca de Eidos 7, la Villa de Wasteland y lo de la zona final. Ninguna fuente de texto dice dónde están.
- **Misiones sin detalle:** First Customer, Angel of Death, I Won't Forget You, Stubbornness, Fallen Angel y Siren's Song solo aparecen en listas; la guía dice dónde se aceptan, pero no su recompensa.
- **Todas las posiciones son aproximadas:** se colocaron a mano a partir de descripciones de texto; en Great Desert, Wasteland y Xion, con las coordenadas de Wand cuando se pudo emparejar el objeto, y si no, junto a su campamento. La forma de mejorarlas es el modo edición y el envío de correcciones.
- **Cajas, cores y Stellar Tears de Great Desert, Wasteland y Xion:** Wand no las numera, así que la mayoría sigue junto a su campamento; solo se movieron a la posición de Wand las que tenían un único candidato claro cerca, y ese emparejamiento está sin verificar. En Xion, Mannequin store, Elevator, Memory Square, Giant statue, Xion center, Sisters' Junk y Gwen's Hair Salon se ubicaron por la forma de la ciudad. Wand tiene un campamento en Xion (Xion Helipad Supply Camp) que las fuentes de texto no listan; no se agregó.
- **Stellar Tears y Bone-Wrenches en NG++:** ninguna fuente dice si Emil, Scarlet y Volt vuelven después de NG+; la guía los acumula. La afirmación de Namu Wiki sobre NG+ no se pudo leer (403).

## Bitácora

- 2026-12-19: **Stellar Tears y Bone-Wrenches se acumulan entre partidas.** Contaban por partida: en cada NG+ las 15 lágrimas y las 5 misiones de Bone-Wrenches salían pendientes aunque ya estuvieran hechas, y aparecían en Cerca, Inicio, el Mapa y «Llevar a Claude». Gamer Guides dice que ambas pasan a NG+ y Game Rant que Scarlet y Volt se van con la tienda comprada; Namu Wiki (que no se pudo leer: 403) diría que Emil y las lágrimas no vuelven en NG+. Nada sobre NG++ (sin verificar). Ahora `acumula: true` en las dos categorías; las mecánicas de los dos DLC lo explican.
- 2026-12-19: **ayuda para empezar NG+ con la guía.** En Más → Tus partidas, el desplegable «¿Ya jugaste tu primera partida sin la guía?» explica el orden: marcar o importar lo de la primera vuelta en «Primera partida», crear después la NG+ y marcar en ella solo lo nuevo; y cómo arreglarlo si ya se marcó todo en NG+. «Importar progreso» enlaza a esa ayuda. El README decía lo contrario (cambiar el tipo a NG+ e importar ahí): corregido.
- 2026-12-19: **historial en una sola partida NG+.** Quien tenía todas sus marcas en una NG+ (importadas, de otro tracker o sin «Primera partida») veía las variantes NG+ como «ya sacaste … de ahí» y ocultas en Mapa, Cerca, Inicio y Claude: la guía da por hecho que lo marcado en la partida activa se sacó en ella. Ahora el jugador lo indica: botón «Conseguí … en una partida anterior» en la ficha del traje; aviso en Inicio y Progreso con un selector (vienen marcados los trajes cuya variante también está marcada); y al importar en una NG+ o posterior, la pregunta «¿de esta partida o de una anterior?». Lo elegido pasa a la partida de arriba o a una «Primera partida» nueva que se crea arriba (`moverAPartidaAnterior`). Solo se mueve lo que se acumula; trofeos y lo de cada partida se quedan, y los contadores no cambian. La sincronización conserva el orden también en el primer guardado.
- 2026-12-09: **revisión de la pesca.** PowerPyx, releída completa, coincide con los 25 peces: tamaño, carnada y cada lugar que la guía le atribuye. The Escapist y Fextralife confirman tamaños y carnadas. Game8, GamesRadar y PC Invasion (ahora Prima Games) no se dejaron leer esta vez (403 o página vacía). Los lugares de Great Desert, Wasteland y Xion siguen en las coordenadas de Wand; Wand no tiene mapas de Eidos 7 ni Eidos 9, así que esos quedan aproximados. Cambios: el Atelier de Eidos 9 avisa que se puede perder (Lily al 100 % y antes de Spire 4); el reloj de Eidos 7 suma la referencia de PowerPyx (camino al Hall of Records); la alcantarilla de Eidos 7 queda sin verificar (solo GamesRadar la lista).
- 2026-12-09: en el mapa, «Qué mostrar» tiene la opción **Quitar del mapa lo conseguido (en vez de atenuarlo)**; se guarda. Los campamentos se quedan (orientan y sirven para viajar), igual que todo en el modo edición; un lugar de pesca se va cuando ya pescaste todos sus peces. Al marcar algo desde su globo con la opción activa, un aviso dice que se fue del mapa y que se desmarca en la Lista.
- 2026-12-09: **cadenas de trajes.** Cada variante NG+ y NG++ sabe de qué traje viene (`variante_de`, 55 enlaces: 37 del texto de cada entrada, 16 con Game Rant, FourSeconds Essential Wear sin verificar y FourSeconds Striped Denim con discrepancia NG+/NG++). La guía aplica las reglas del juego con tus partidas: de cada cofre, tienda o misión sale un traje por partida; la variante, solo si el anterior es de una partida previa; y solo desde el tipo de partida que pide. Cerca, el Mapa, «Te falta en…» y Claude (chat y «Llevar a Claude») solo sugieren el que te toca; la Lista explica por qué los demás no («Ahí primero te toca Black Wave»); la ficha muestra la cadena. Antes, en una primera partida, Cerca sugería 35 variantes que no podían salir.
- 2026-12-09: el modo sin spoilers llega completo a Claude. Lo que leen sus herramientas (resultados, errores y descripciones) pasa por el mismo filtro que la pantalla (▒▒▒, «Región N»); una región oculta da un error que no la nombra; no puede marcar ni mostrar objetos ocultos. «Llevar a Claude» trae la línea del modo, tapa los nombres y omite los IDs ocultos. Las instrucciones (asistente y proyecto) le piden avisar que algo es spoiler y preguntar antes de contestar.
- 2026-12-09: las tiras de chips (categorías en Lista, Cerca e Inicio; temas en Progreso) ya no se salen de la pantalla: van en renglones alineados y, si no caben en 2–3 renglones, el último chip es «Ver todas (N)»; el elegido siempre se ve. El resumen de la Lista y el total de Progreso son una sola línea (cuenta, barra, %), y cada categoría de Progreso es nombre, barra y cuenta en columnas alineadas (dos columnas en escritorio).
- 2026-12-09: al entrar a la Lista desde Progreso (o desde el Inicio), los chips y selectores dejaban de filtrar y no se podía quitar el filtro: esas pantallas reemplazaban el objeto de filtros y la Lista seguía modificando el anterior. Ahora lo cambian en su lugar, la Lista lee los filtros al usarlos y sus controles muestran el filtro en uso.
- 2026-12-09: marcar algo en la Lista o en Cerca ya no regresa la página hasta arriba: se queda donde estaba y el foco sigue en la casilla (o en la que quedó en su lugar).
- 2026-12-09: **Inicio** es una pestaña fija, la primera de la barra. Las pestañas toman el ancho de su texto para que las siete quepan desde 320 px.
- 2026-12-09: dentro de Claude, el Inicio también se abre cuando las marcas llegan de la cuenta después de abrir la guía (el almacenamiento del navegador puede empezar vacío), si el jugador no ha empezado a hacer algo. El repositorio es público y la guía se publica en GitHub Pages.
- 2026-12-09: **perfiles de seguimiento**. Cada partida sigue un solo perfil (antes Platino y Todos los trajes se podían sumar, y al elegir Platino se marcaba solo el de trajes). La guía trae Todo, Platino, Todos los trajes y Banco de datos de EVE (trofeos, trajes, latas, Stellar Tears, retos de fotos y peces); el jugador crea, edita y borra los suyos (nombre, descripción, categorías) o hace su versión de uno de la guía. Se guardan con el progreso y se sincronizan. El filtro ahora es estricto: la búsqueda y la Lista ya no muestran lo que queda fuera, y Claude solo responde sobre lo que incluye el perfil (sus herramientas solo devuelven eso y no marcan lo demás). Los campamentos siguen en el mapa como referencia. Las selecciones del formato anterior se convierten en el perfil de la guía igual o en uno propio, «Mi selección».
- 2026-12-09: nuevo campamento **Xion Helipad Supply Camp** (punto de Wand). El trofeo pide 89 y la guía ya tenía 89 sin Xion; una guía de trofeos supone que los de Xion no cuentan (sin verificar).
- 2026-12-09: el mapa tiene un botón ⌖ junto al zoom para centrarlo y volver a ver toda la región.
- 2026-12-09: pantalla de **Inicio**: se abre una vez por visita si hay progreso (no al recargar) y se puede apagar. Muestra el avance de lo que sigue la partida, lo último que se marcó (se guarda solo en el dispositivo, desde ahora), dónde estaba el jugador con «Seguir donde me quedé», «Qué me falta cerca de» su campamento y lo que falta en esa región por categoría. El título de la guía lleva a ella.
- 2026-12-09: en **Más**, cada partida es una tarjeta con «Usar esta», «Editar» (nombre, tipo y orden) y «Borrar», que pide confirmación; borrar la única partida empieza de cero. Nueva tarjeta **Qué quieres seguir**, por partida: atajos Todo, Platino (los trofeos y las categorías que piden) y Todos los trajes, más categorías sueltas. La Lista, el Mapa, Cerca, el Progreso y lo que recibe Claude se limitan a eso; buscar por nombre o elegir una categoría en la Lista la muestra igual. Los campamentos siempre se ven en el mapa.
- 2026-12-09: los 31 campamentos, varios lugares y 295 objetos de Great Desert, Wasteland y Xion usan las coordenadas del mapa interactivo de Wand, convertidas a cada esquema. Corrigió 13 campamentos que se habían identificado mal a ojo, le dio punto a Matrix 11 Supply Camp y a 31 objetos que no tenían, y agregó en el mapa la entrada a Matrix 11, la salida del hipertubo, el túnel a Xion en Wasteland, y la entrada al Arca y el elevador de la Cámara de Presencia en Xion.
- 2026-12-09: los archivos para Claude (`index.html`, `conocimiento.zip`, `knowledge.zip`) también están en la carpeta `descargas/` del repositorio, para bajarlos sin entrar a Releases. `npm run descargas` los genera y la integración continua falla si no coinciden con el código. Las coordenadas de otros mapas ya se pueden usar para ubicar puntos.
- 2026-12-08: Great Desert, Wasteland y Xion se parecen al mapa del juego. El contorno se sacó, simplificado, de las capturas del jugador; los campamentos se ubicaron a ojo sobre una captura con íconos y cada punto se movió junto con su campamento. Cada esquema dice qué parte cubre una captura completa del mapa (`area`), así que con una captura así los puntos caen casi en su lugar sin acomodar nada. Prueba nueva: ningún punto de esas regiones queda fuera del contorno.
- 2026-12-08: íconos del mapa más fáciles de leer. Cada categoría tiene su propio dibujo, blanco sobre su color, con borde blanco y halo oscuro para verse sobre el esquema y sobre una captura oscura. La leyenda debajo del mapa dice qué es cada ícono, solo con las categorías que hay en pantalla. Los dibujos son propios, no los del juego.
- 2026-12-08: botón Deshacer en el mapa. Revierte uno por uno los cambios de puntos de la región: puntos y campamentos arrastrados, lugares acomodados, el área del mapa y pines. Los campamentos movidos sobre la imagen no tenían cómo regresar; ahora su ficha tiene "Volver a la posición de la guía".
- 2026-12-08: instalación en Claude corregida tras una prueba desde cero. Los archivos se descargan de un Release de GitHub (`index.html`, `conocimiento.zip`, `knowledge.zip`), sin cuenta de GitHub ni Actions. Ahora explica los dos tipos de proyecto de Claude, aclara que se sube solo `index.html`, dice que hay que elegir el tipo de partida antes de importar explica qué da compartir tu artifact frente a que cada quien publique su copia, y cómo actualizar el artifact. Confirmado: un chat normal de Claude publica el artifact.
- 2026-12-08: el modo alinear ya no pide lugares de memoria. Al cargar la captura, los puntos aparecen encima de inmediato, con el esquema estirado sobre la imagen o sobre el área que marques. Cada campamento que acomodes, primero los que ya activaste, corrige sus vecinos. Corregido: el mapa podía quedar corrido después de encuadrarse.
- 2026-12-08: modo alinear. La captura del mapa del juego que cargue cada quien, con sus proporciones reales, y los puntos de la guía encima, acomodados a partir de 3 o más lugares conocidos. No encontré ningún mapa del juego con licencia libre (Wikimedia Commons, Openverse, wiki de Fandom), así que la guía no incluye ninguno.
- 2026-12-08: pestaña Claude, la primera. Como artifact, la guía abre ahí, con el chat, dónde estás y preguntas sugeridas; en la web tiene "Llevar a Claude" y la guía sigue abriendo en la lista. Las fichas y "Cerca" tienen un botón para preguntarle a Claude. Corregido: el primer "Ver en el mapa" no acercaba el mapa al punto.
- 2026-12-08: las instrucciones ponen primero el uso en Claude (proyecto y artifact); el navegador y la app instalada quedan después, como otras formas de usar la guía.
- 2026-12-08: la guía en inglés. Botón ES / EN, 1,657 textos de los datos traducidos (`npm run validate` falla si falta alguno), el asistente y "Llevar a Claude" en el idioma elegido, y los archivos de conocimiento para proyectos de Claude también en inglés (`claude/knowledge/`).
- 2026-12-08: la licencia del código cambia de MIT a GPL-3.0-or-later. Los datos siguen con CC BY 4.0.
- 2026-12-08: repositorio en inglés, con versión en español de cada documento.
- 2026-12-08: artifact de Claude. Sincronización con la cuenta que combina los cambios entre dispositivos y nunca escribe sin respuesta del servidor, diálogos propios y descargas que funcionan dentro de Claude.
- 2026-12-08: pesca y Ocean String.
  - Los 25 peces, contrastados entre PowerPyx, Game8, GamesRadar y PC Invasion (lugares) y The Escapist (tamaño y carnada): todos verificados y sin los 4 conflictos anteriores. El mapa tiene un marcador por lugar de pesca con sus peces, la carnada y las casillas.
  - Ocean String: ruta corregida (Rail Yard → Underground Sewer → Rotten Labyrinth), confirmada por un comentario en Game Rant. Strange Signal se completa en el Scrap Yard de Wasteland, no en Matrix 11.
  - Progreso: los IDs viejos se traducen también al cargar lo guardado, y las marcas que Claude haga en `checked` desde un chat ya no se ignoran.
- 2026-12-07: fase 6. README en español (instalación en iPhone y Android, uso con Claude, artifact, correcciones, fuentes y aviso legal), licencias MIT y CC BY 4.0, flujo de GitHub Actions (validación, pruebas y publicación en Pages), plantilla de issue y revisión de accesibilidad con axe (0 fallas WCAG A/AA en tema claro y oscuro). Gatos y mariposas, cruzados con Siliconera.
- 2026-12-07: fase 5. Modo sin spoilers probado (regiones, jefes, finales y textos), índice en Progreso y registro de la barra de Lily por partida (el juego no deja consultarla). Los textos públicos ya no mencionan "el chat": dicen "la versión anterior de esta guía".
- 2026-12-07: fase 4. Todas las regiones con los coleccionables de PowerPyx (los conteos por categoría cuadran con su desglose: 89 campamentos, 112 documentos, 186 memory sticks, 23 contraseñas, 20 + 20 cores, 15 módulos del Tumbler, 12 exospinas). 35 misiones, 28 peticiones, 5 misiones de NIKKE, retos del Boss Challenge y mecánicas. Las 49 latas, cruzadas con Game8. Pendiente: la lista completa de los 19 jefes del Boss Challenge (ninguna fuente legible la trae) y los nombres en el juego de los campamentos de las regiones lineales.
- 2026-12-07: fase 3. Herramientas del asistente (buscar, pendientes_cerca, progreso, marcar, desmarcar, mostrar_en_mapa) con confirmación antes de guardar; "Llevar a Claude" con texto de hasta 14,000 caracteres; kit `claude/` con conocimiento generado. Probado con un `sample` simulado: llamadas a herramientas, confirmación, mapa, IDs como botones, `not_granted`, `rate_limited` y página sin `claude.use`.
- 2026-12-07: fase 2. Great Desert completo (campamentos con nombre deducido cruzando PowerPyx y Game8; 3 cajas y 1 módulo del dron que PowerPyx no lista, marcados como discrepancia), 25 peces, esquema SVG propio y "Cerca de mí". La entrada a Matrix 11 queda sin punto: ninguna fuente de texto dice dónde está.
- 2026-12-07: fase 1. Migración de los datos del Banco de datos de EVE (130 trajes, 49 latas, 15 Stellar Tears, 31 fotos) y lista completa de 45 trofeos con alias para los IDs viejos. Importar el formato anterior: sin perder marcas, con los IDs viejos traducidos. Pruebas: 5 unitarias y 12 en navegador (390 px y escritorio, sin errores en consola, sin peticiones externas, PWA sin conexión).
