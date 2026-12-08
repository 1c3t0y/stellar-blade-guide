# Avance de la guía

Guía no oficial, sin relación con Shift Up ni Sony.

Este archivo lleva el plan por fases, el inventario de lo que cubre la guía y el estado real de los datos. La tabla de la sección "Estado de los datos" la genera `npm run avance` a partir de `data/*.json`; no se edita a mano.

## Definiciones

- **Con ubicación:** la entrada tiene un punto en el mapa esquemático de su región (`pos`). Todos los puntos empiezan como `aprox`: los coloqué a mano sobre un esquema propio a partir de descripciones de texto, sin copiar coordenadas de ningún sitio. Un punto pasa a `confirmada` solo cuando alguien lo corrige contra el juego y la corrección entra al repositorio.
- **Verificada:** al menos dos fuentes independientes (de autores distintos) mencionan el objeto con ese nombre en esa región, y ninguna lo contradice. El cruce es por nombre; los pasos de "cómo llegar" se escriben con palabras propias a partir de una de ellas. Si solo hay una fuente, o si las fuentes no coinciden, la entrada se muestra como "sin verificar", aunque tenga su URL.
- **Nombre en español:** los trofeos usan el nombre oficial de España (Eliteguías). En los trajes, `nombre_es_oficial` viene del chat original y no lo pude comprobar contra el juego.
- **Discrepancia:** cuando las fuentes no coinciden, la entrada lo dice en el campo `discrepancia`, sin elegir una versión en silencio.

## Plan por fases

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Esqueleto: Vite + JS sin framework, Leaflet 1.9.4, PWA (manifest + service worker), build de un solo archivo, perfiles, guardado local, importar/exportar, datos que ya existían (130 trajes, 49 latas, 15 Stellar Tears, 31 fotos, trofeos) | hecha |
| 2 | Great Desert completo: 20 campamentos, 67 cajas, 52 memory sticks, 19 documentos, 5 contraseñas, 16 latas, cores, módulos, trajes, 7 Stellar Tears, 10 fotos de Pisces, pesca del Oasis, esquema SVG del desierto, "Cerca de mí" | hecha |
| 3 | Asistente con Claude: kit `claude/` (instrucciones de proyecto y del asistente, `npm run build:claude`), botón "Llevar a Claude", panel "Pregúntale a la guía" con `sample` y herramientas | hecha |
| 4 | Resto de regiones y categorías: Eidos 7, Xion, Wasteland, Altess Levoire, Matrix 11, Abyss Levoire, Eidos 9, Spire 4 y zona final; pesca, misiones, peticiones, DLC (Emil, Volt, Scarlet), Boss Challenge | pendiente |
| 5 | Trofeos (45), puntos de no retorno, los 3 finales, barra de Lily, modo sin spoilers | pendiente |
| 6 | Pulido: accesibilidad, rendimiento, README, licencias, GitHub Actions, pruebas | pendiente |

Al cerrar cada fase: prueba en navegador a 390 px y en escritorio sin errores en consola, `npm run validate`, importación de `contexto/mi-progreso.json` y prueba del asistente con un `sample` simulado.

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
| Bone-Wrenches (DLC NIKKE) | por investigar | Peticiones de Scarlet y Volt; tienda de Volt (Wasteland) |
| Boss Challenge | 19 jefes | Dificultades, presets y recompensas |
| Pesca | 25 especies | Puntos de pesca y premios de Clyde |
| Retos de fotos | 4 retos, 31 fotos | Xion (1 + 10), Wasteland (10), Great Desert (10) |
| Misiones secundarias y peticiones | por investigar | Qué desbloquean y si suben la barra de Lily |
| Barra de Lily | 1 mecánica | Qué la sube y cómo saber el porcentaje |
| Equipo (Gear) | parcial | Solo el que las fuentes ubican en un punto concreto |

## Estado de los datos

<!-- AVANCE:INICIO -->
Cada celda: **objetos / con ubicación / verificados**. Generado el 2026-12-08.

| Región | Trajes | Latas | Campamentos | Beta Cores | Body Cores | Peces | Stellar Tears | Contraseñas | Retos de fotos | Exospinas | Módulos del Tumbler | Módulos del dron | Núcleos de arma | Documentos | Memory sticks | Datos de Naytiba | Cajas | Trofeos | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Eidos 7 | 9 / 0 / 9 | 3 / 0 / 0 | · | · | · | 2 / 0 / 2 | · | · | · | · | · | · | · | · | · | · | · | 4 / 0 / 4 | 18 / 0 / 15 |
| Xion | 33 / 0 / 31 | 8 / 0 / 8 | · | · | · | 8 / 0 / 7 | · | · | 11 / 0 / 0 | · | · | · | · | · | · | · | · | · | 60 / 0 / 46 |
| Wasteland | 21 / 0 / 21 | 15 / 0 / 15 | · | · | · | 4 / 0 / 3 | 8 / 0 / 0 | · | 10 / 0 / 0 | · | · | · | · | · | · | · | · | 1 / 0 / 1 | 59 / 0 / 40 |
| Altess Levoire | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 1 / 0 / 1 | 1 / 0 / 1 |
| Matrix 11 | 10 / 0 / 9 | 3 / 0 / 0 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 3 / 0 / 3 | 16 / 0 / 12 |
| Great Desert | 16 / 14 / 14 | 16 / 16 / 15 | 20 / 19 / 19 | 3 / 3 / 2 | 3 / 3 / 3 | 11 / 11 / 9 | 7 / 7 / 7 | 5 / 5 / 4 | 10 / 10 / 10 | 2 / 2 / 0 | 1 / 1 / 1 | 4 / 4 / 2 | 3 / 3 / 0 | 19 / 18 / 17 | 52 / 51 / 50 | 4 / 4 / 4 | 70 / 70 / 0 | 2 / 0 / 2 | 248 / 241 / 159 |
| Abyss Levoire | 3 / 0 / 3 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 1 / 0 / 1 | 4 / 0 / 4 |
| Eidos 9 | 9 / 0 / 9 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 9 / 0 / 9 |
| Spire 4 | 8 / 0 / 8 | 4 / 0 / 0 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 3 / 0 / 3 | 15 / 0 / 11 |
| Zona final | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 4 / 0 / 4 | 4 / 0 / 4 |
| General (sin región) | 21 / 0 / 16 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | 26 / 0 / 26 | 47 / 0 / 42 |
| **Total** | **130 / 14 / 120** | **49 / 16 / 38** | **20 / 19 / 19** | **3 / 3 / 2** | **3 / 3 / 3** | **25 / 11 / 21** | **15 / 7 / 7** | **5 / 5 / 4** | **31 / 10 / 10** | **2 / 2 / 0** | **1 / 1 / 1** | **4 / 4 / 2** | **3 / 3 / 0** | **19 / 18 / 17** | **52 / 51 / 50** | **4 / 4 / 4** | **70 / 70 / 0** | **45 / 0 / 45** | **481 / 241 / 343** |

- Objetos con fuentes que no coinciden (campo `discrepancia`): 22.
- Objetos sin verificar (una sola fuente o sin cruce): 138.
<!-- AVANCE:FIN -->

## Decisiones

- **Coordenadas:** las páginas de Wand y MapGenie traen coordenadas en sus datos. No las uso, ni siquiera transformadas. Los puntos se ubican a mano desde descripciones de texto, y el jugador puede corregirlos con su propio fondo y el modo edición.
- **Nombres de trofeos:** la única lista oficial en español que pude leer es la de España (Eliteguías: "Vuelta a la Colonia", "Coste de los recuerdos perdidos", "Técnica minuciosa"). Los nombres latinoamericanos que usaba el chat original ("Regreso a la Colonia", "Costo de los recuerdos perdidos") no los pude verificar. Cada trofeo guarda los dos y los IDs viejos quedan como alias, para que `mi-progreso.json` se importe sin perder marcas.
- **Zona final:** es una región propia en la guía, aunque PowerPyx la cuente dentro de Xion y Wasteland.

## Bitácora

- 2026-12-07: lectura del contexto, inventario y plan.
- 2026-12-07: fase 3. Herramientas del asistente (buscar, pendientes_cerca, progreso, marcar, desmarcar, mostrar_en_mapa) con confirmación antes de guardar; "Llevar a Claude" con texto de hasta 14,000 caracteres; kit `claude/` con conocimiento generado. Probado con un `sample` simulado: llamadas a herramientas, confirmación, mapa, IDs como botones, `not_granted`, `rate_limited` y página sin `claude.use`.
- 2026-12-07: fase 2. Great Desert completo (campamentos con nombre deducido cruzando PowerPyx y Game8; 3 cajas y 1 módulo del dron que PowerPyx no lista, marcados como discrepancia), 25 peces, esquema SVG propio y "Cerca de mí". La entrada a Matrix 11 queda sin punto: ninguna fuente de texto dice dónde está.
- 2026-12-07: fase 1. Migración de los datos del Banco de datos de EVE (130 trajes, 49 latas, 15 Stellar Tears, 31 fotos) y lista completa de 45 trofeos con alias para los IDs viejos. Importar el formato anterior: sin perder marcas. Pruebas: 5 unitarias y 12 en navegador (390 px y escritorio, sin errores en consola, sin peticiones externas, PWA sin conexión).
