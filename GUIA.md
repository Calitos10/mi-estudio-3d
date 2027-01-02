# De una idea a un vídeo

Para el usuario: escribe la idea en el chat («una comedia de 25 s en una cocina»). La IA propone el guion, tú lo cambias o lo apruebas, y recibes el vídeo para descargar.

## Pasos de la IA
0. `npm ci` y `node estudio.mjs comprobar`: dice si falta algo. No gasta caracteres.
1. Idea en `proyectos/<nombre>/prompt.md`. Guion corto en `guion.json` (reglas en `esquemas/guion.schema.json`, ejemplo en `proyectos/el-ultimo-donut`). Enséñalo antes de gastar voz.
2. `node estudio.mjs planificar <nombre>`: comprueba el guion y dice la duración.
3. `node estudio.mjs voces <nombre>`: graba y comprueba las frases. Las ya grabadas no se pagan otra vez.
4. `node estudio.mjs revisar <nombre> [p03 p07]`: mide cada plano, prueba hasta 5 cámaras y guarda la elegida en `camaras.json`. Si dice OJO, cambia el guion de ese plano. Unos 2 min 30 s para 12 planos.
5. `node estudio.mjs mirar <nombre> [segundos]`: mira fotogramas de todos los planos. El revisor no ve gestos raros, piezas atravesadas ni si se entiende el chiste.
6. `node estudio.mjs crear <nombre>`: vídeo y control de calidad. Vuelve a planificar desde `guion.json` antes de dibujar. Tarda (36 s de vídeo, entre 20 y 35 min): lánzalo en segundo plano. Si se corta, repite la orden y sigue donde estaba.
7. Transcribe también el vídeo terminado: el control de cada toma puede pasar por alto un tartamudeo (pasó con «Ca-Café Lunes»). Si ocurre, cambia la etiqueta de esa frase y regraba solo esa. No uses `[clear]` en las etiquetas: la voz carraspea.

## El guion corto
- `categoria`: comedia, terror, misterio, romance, aventura, drama, anuncio, explicacion, espacial o ciudad. Decide luz de relleno, ritmo, cámara, color y música (`motor/estilos.json`).
- `plano`: `general` (todos), `primer`, `muycerca`, `hombro` (por encima del otro), `detalle` (un objeto), `cenital` (desde arriba), `ojos` (lo que ve un personaje: `"ojos": "nora", "ver_a": "leo"`) y `negro`.
- Con más de dos personas, `sobre` elige el hombro o a quién da la cara. `foco` cambia el enfoque: `[{"t": 0, "en": "leo"}, {"t": 1, "en": "nora"}]`. `viene` trae la cámara desde otro sitio, `fija` impide que el revisor la cambie, `luz_caras` aclara solo a los personajes y `sin_reflejo` (en el personaje) lo borra de los cristales. Ejemplo: `proyectos/cuatro-platos/guion.json`.
- `a`: a quién se ve. `actuan`: emoción, a qué mira, gesto (mesa, senalar, pensar, ofrecer, encoger, taparse, libre) y `mastica`, con `t` para cambiar a mitad de plano. Lo que no se dice sigue igual que en el plano anterior.
- `piezas` y `cambios`: objetos que aparecen o desaparecen. `ruidos`: sonidos sueltos. `silencio`: sin música en ese plano, para que respire un chiste o un susto.
- `distancia`: más de 1 aleja la cámara.

## Decorados nuevos
Primero `bash fabricas/preparar.sh` (menos de un minuto): instala Blender para Python en `.cache/blender` y dice qué `python` usar abajo.

Una lista de piezas en `fabricas/escenarios/decorados/<nombre>.json`, sin código. Si falta una pieza, se añade al catálogo de `decorado.py` y queda para siempre.
1. `python fabricas/escenarios/decorado.py <lista> --vista imagen.png` (2 min) para verlo.
2. `--hornear carpeta --tam .4 --muestras 8` para probar; `--tam .72 --muestras 10` para el bueno (menos de 10 min).
3. Copia la carpeta a `biblioteca/escenarios/<nombre>`.

Aire libre: `cielo` en `escenario` pinta un cielo que cambia con las capas `dia` y `tarde` (ejemplo: `azotea.json`), y `ambiente` dice con qué luz se empieza. Un efecto `luz` hace el cambio; el plano siguiente sigue con esa luz. `luz_actores` puede ir separada por capa.

Para explicar la luz: `rayos` (atraviesa el prisma del escenario) y `fotones` (`dia` o `tarde`: el azul rebota, el rojo sigue).

Noche y miedo (ejemplo: `cocina-noche.json` y `proyectos/a-las-3-07`):
- `pantalla` en una escena pone el móvil en la mesa (sitio `movil` del escenario): `tipo` `chat` o `bloqueo`, `hora`, `cambios` de hora, `audio` (con `suena`), `graba` y `reflejo`. Sigue igual en los planos siguientes.
- Voz `por`: `movil` (altavoz), `pasillo` (lejos, con eco) o `interfono`. Con `por`, la boca no se mueve.
- Figura de fondo: personaje con `fondo: true` y `oscuro` (0 a 1). `ver` dice en qué segundos aparece; `sitios: {"otra": null}` la quita.
- `reloj` pone la hora del reloj digital y el efecto `planta` la cambia. Efecto `luz` con `mudo`: sin golpe de apagón. Ruidos: `respira`, `latido`, `chispazo`, `subida`. De ciudad: `clic` (interruptor), `farola`, `oleada` (`cae: false` si sube), `tren`, `zumbido` (bombilla) y `amanecer`; de fondo, `sonido: "viento"`.
- Encuadre fino: `angulo`, `aire`, `nitido`, `pulso`. `rotulos`: texto pequeño.
- `bucle: true` y último plano con `mover: "llegar"`: acaba justo donde empieza el primero. `portada: {plano, t}`: fotograma de portada.

Vapor: `humos` en `escenario`, con el punto y la altura.

En la lista van también los `sitios` (dónde se sienta o está cada personaje), los `detalles` (objetos para primeros planos) y los planos `generales`. Hace falta fondo largo en las direcciones de cámara: otra habitación, una ventana.

Espacio y cámara libre (ejemplo: `proyectos/capsula-666`):
- `ritmo_voz` (1.08 = un 8 % más rápida): cambia la velocidad sin tocar la grabación ni gastar caracteres; los subtítulos la siguen. `musica` (con los estilos `espacial` y `ciudad`): `inquieta` es el plano desde el que la música se vuelve tensa, `golpe` (`plano`, `t`) el momento al que suben los latidos, `fuerza` el volumen por plano y `calla` el plano en el que la música se corta en seco y no suena (con `silencio: true` en ese plano también se quita el ambiente).
- La música y los efectos bajan solos cuando hay voz (`"agacha": true` en el estilo).
- `plano: "libre"`: la cámara se escribe en `claves` (`t`, `pos`, `mira`, `foco`, `inclina`, `fov`) y pasa por esos puntos sin salirse. `dura` manda; `sigue: true` en una frase deja que continúe en el plano siguiente.
- `espacio` (motor en `motor/espacio.js`): `celdas` (`personas`), `cambios` de luz por cápsula, `olas`, `dentro`, `calcas` (`texto`, `mano`, `ojos`), `barras`, `conjuntos` (mover la nave), `fuego`, `nubes`, `ojo_de_buey`, `botones` y `fundido`. Una cápsula se nombra por `[columna, fila]`: así la 666 está siempre en el mismo sitio.
- Escenarios hechos de objetos: `repetidos` (rejillas y series), `conjuntos`, `universo` (cielo y planetas), `telones` y `brillos`. Los objetos salen de `decorado.py` con `"objeto": true` y van a `biblioteca/objetos`; con `lejos` se guarda además una versión ligera.
- Nave gigante (ejemplo: `proyectos/nave-estadio`): escenario `nave-estadio`, siempre con `plano: "libre"`, `pulso: 0` y `desenfoque` de .0009 a .002. `nave`: `luces` (`modo` sectores, centro, borde o todo; `color` azul, dorado, rojo o apagado; `inicio`, `fin`), `motores`, `puntos`, `claves` (moverla), `cesped` y `dentro`. `orbita`: sol, Tierra, planetas y luz. `torre` y `estelas`, aparte. Para posarla en otro lugar: `espacio.estadio`.
- La persona dormida de `capsula` se prepara antes con `node fabricas/personajes/posar.mjs fabricas/personajes/posturas/durmiente.json .cache/fab/durmiente.json`.
- `subtitulos: {estilo: "palabras", destaca: [...]}`: arriba, palabra a palabra y con recuadro azul. `cifras` en una frase cambia lo dicho por el número escrito.
- Móvil con `pantalla.tipo: "compartir"`: fotos de `biblioteca/objetos/movil/fotos`.
- Ciudad de noche (ejemplo: `proyectos/ventana-404`): escenario `ciudad`, siempre con `plano: "libre"`. Todo va dentro de `ciudad`, con tiempos desde el principio del plano:
  - `luz`: lista de claves con `dia`, `luna`, `rojo` (0 a 1), `alt` (altura en metros a la que baja el sol), `niebla`, `baja` y `alto` (niebla de los valles; desde el aire, `baja` 3 y `alto` 70-85) y `ambar`.
  - `encendidas` (parte de ventanas encendidas al empezar) y `cambios`, hasta 6 olas: `inicio`, `centro`, `vel` en m/s, `reparto` en segundos, `parte`, `a` (1 enciende, 0 apaga) y `falla` (parpadea).
  - `especiales`, hasta 6 ventanas con nombre: `color`, `claves` con `n`, `falla`, `late`, `foco` (luz que echa a la fachada) y `tinte` (0 a 1: cuánto cede el papel de la pared ante el color de la luz; .72 para una habitación amarilla). Los nombres se definen en `ventanas` del escenario, por torre, cara y celda.
  - `siluetas` (personaje, ventana y sus gestos; `oculta` quita partes como la barba, `ojos` los hace brillar y `corta` las corta a la altura de la repisa; con `oscuro: 0` y `luces` por delante se ve a la persona a color, con `emociones`, `mira` y `manos`), `calcas` (texto en el cristal), `farolas` (se encienden calle a calle), `tren`, `estacion` y `charcos` (solo a pie de calle).
- Dormitorio y figura encapuchada (ejemplo: `proyectos/el-armario`): escenario `dormitorio`, siempre con `plano: "libre"`. Luces por capas: `noche`, `farola`, `coche` y `amanecer`.
  - `cama`: la manta se mueve de verdad. `postura` (arriba, lado, pared, estirado, sentado, vacia), `hunde` (dónde se hunde el colchón) y `embozo`. El personaje dormido lleva `acostado`.
  - `actores` con `marcha`: anda pisando de verdad. `pos`, `dura`, `por` (puntos intermedios), `mira_camino`, `baja` (cuánto se agacha) y `pies`. En el intruso, `boca` (0 a 1) descubre solo la mitad de abajo de la cara.
  - `acciones`: mueve piezas sueltas (`hoja-izq`, `hoja-der`, `puerta`). `barrido`: faros de un coche por la pared. `ojo`: un ojo suelto en lo oscuro. `luces`: luz de más para las caras.
  - `reproductor`: vídeo del móvil a pantalla completa. `reloj` son parejas de segundo del plano (`t`) y segundo de la grabación (`s`); de ahí salen solos la barra, la hora y el «x64». También `volumen`, `onda`, `toca` y `pausa`.
  - `tarjetas`: dos opciones con foto. `destaca` dentro de una frase: recuadro azul solo en esa frase.
  - Móvil con `pantalla.tipo` `galeria`, `fin` o `ajuste-alarma`.
  - `apaga: [de, a]` en un actor: se funde a negro entre esos segundos y desaparece (para meterse en lo oscuro).
- Sonido y subtítulos de terror:
  - `pisa` (volumen) en un actor con `marcha`: suena una pisada cada vez que apoya un pie.
  - Ruidos: `bisagra`, `crujido`, `muelles`, `coche`, `rapido` (con `atras` para rebobinar), `alarma` y `roce`.
  - `por` en un diálogo cambia cómo suena: `cerca` (susurro pegado al oído), `sueno` (dormido) y `dentro` (tras una puerta).
  - `silencio: [de, a]`: corte de todo el fondo solo en ese tramo del plano. `agacha`: los efectos bajan cuando hay voz.
  - `altura_subtitulos` por plano, también con subtítulos palabra a palabra, para no tapar caras.
  - En cámaras cercanas o en mano, `pulso` muy bajo (.01 a .03): con más, el encuadre salta.

## Caché
Los trozos dibujados se guardan en `.cache/planos` (máximo 3 GB; se borra lo más antiguo). Cambiar un guion redibuja solo los planos tocados; cambiar el motor o un decorado, todo lo que lo use. La caché no va al repositorio: en una sesión nueva se dibuja todo otra vez.

## Lo que todavía no hace solo
Personajes nuevos sin tocar código (hoy: sus medidas van en `fabricas/personajes/personaje.py` y se exportan con `--paso .08`), y que el director ponga a andar a alguien (el motor sí sabe: `pasos` en `proyecto.json`).
