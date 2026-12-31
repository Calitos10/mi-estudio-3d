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
- `come` (segundos) mueve un poco las manos junto al plato. `luces` añade focos a un plano: `[{"desde": [0, 1.1, 1.1], "fuerza": 0.9, "color": "#ffcfa6"}]`.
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

## Personajes de comedia (cara elástica)
Ejemplo: Vega y Óscar. Medidas en `fabricas/personajes/personaje.py`; exportar con `--paso .10` (unos 2 min). Para retocar una pieza: `PIEZAS=pelo,cejas` delante de la orden.
- Gestos solo para ellos: enamorada, coqueta, seguridad, recelo, panico, pillado, grito, digno, llena, verguenza y agotado. `golpe` en cada uno regula el rebote (0, sin rebote).
- Hoja de caras: `node fabricas/personajes/hoja.mjs <hoja.json> <salida.jpg>`; con salida `.mp4`, prueba en movimiento con voz. Ejemplos en `proyectos/ascensor-dia-1/diseno`.

## Comedia con decorado doble
Ejemplo: `proyectos/ascensor-dia-1/guion.json`, con el escenario `ascensor-cuarto` (cabina abajo, cuarto de máquinas encima, los dos en el mismo modelo). Siempre `plano: "libre"`; `sala` elige dónde se está y `luz: ["cabina", "cuarto"]` ilumina a los personajes de los dos sitios.
- `gente`: `personaje`, `puesto` (sitios con nombre del escenario) y `actua`, una lista en el tiempo. La primera es el punto de partida; las demás llevan `t` y `dura`. Cada una admite `emocion`, `fuerza`, `golpe`, `cabeza`, `tronco`, `mira` (un punto del escenario, `"camara"` o metros), `pose`, `manos`, `puntillas` y `empana`. `descansado: true` quita ojeras y barba a Óscar.
- Poses en `motor/poses.json`: manos-al-pecho, tocarse-solapa, locutor, tubo-abajo, en-jarras, sujetar-casco, dormido, palanca-y-movil, oido-al-techo, sorpresa y otras. Se adaptan a la estatura.
- `utileria` (catálogo en `motor/utileria.js`): tubo, movil, casco, palillos, fideos, escupitajo, salpicadura, burbujas, corazones, ondas, vapor, chispas, pua, sudor y pizarra. Con `mano: {actor, lado}` va sujeto; con `claves` cambia en el tiempo (`dobla`, `moja`, `caldo`, `vibra`...). El tubo se dobla siempre hacia el suelo y lleva `letrero`. `fideos` con `boca: "nombre"` cuelgan de los labios de ese personaje.
- `marcadores` en el guion define la lista; en cada plano, `true` los enseña, `entran` los hace aparecer uno a uno y `cambios: [{t, id, valor}]` los modifica. El valor se recuerda en los planos siguientes.
- `bocadillo` en una frase la saca en un globo (`pos`, `cola`, `ancho`, `forma: "onda"` para voces por altavoz) y la quita de los subtítulos; sigue en el SRT. `bocadillos` añade globos sin frase nueva.
- `vinetas`: `rotulos`, `destellos` y `tubo` (vista desde dentro del monitor). `monitor: true` enseña en la pantalla del cuarto lo que ve la cámara de la cabina, en directo. `partida` divide la pantalla en dos tomas.
- `subtitulos: {estilo: "comedia", destaca: {palabra: "#color"}}`: abajo, grandes. `altura_subtitulos` en un plano los sube o baja para no tapar caras.
- Música por piezas (estilo `romcom`): `musica: {volumen, pistas: [{pieza, de, a, t, hasta, corta, volumen}]}`. `de` y `a` son planos; `hasta`, segundos dentro del último; `corta`, en seco. Piezas: `balada`, `trastada`, `tension`, `ensueno` y `colgado`. Donde no hay pista, silencio.
- `ruidos: [{tipo, t, volumen, dura}]` en un plano pone efectos. Los de comedia están en `motor/gags.mjs`: raya, barrido, plantado, sospecha, sorbo, escupe, chapoteo, casco, borboteo, movil, alarma, boton, ronquido, redoble, remate, tiza, grillos, puntita, traga y pop. Ambientes: `terciopelo` y `maquinas`.
- En una frase: `trozos: [[a, b], ...]` usa solo esos segundos de la toma (repetir uno hace un tartamudeo, sin gastar), `por: "altavoz"` o `"sopa"` cambia la voz, `boca` dice quién mueve los labios y `escrito`, lo que pone el SRT.
- `portada: {t, escena}`: un plano solo para la portada, escrito como una escena (admite `partida` y rótulos).
- `node estudio.mjs sonido <proyecto>` monta solo el audio en unos segundos.

## Caché
Los trozos dibujados se guardan en `.cache/planos` (máximo 3 GB; se borra lo más antiguo). Cambiar un guion redibuja solo los planos tocados; cambiar el motor o un decorado, todo lo que lo use. La caché no va al repositorio: en una sesión nueva se dibuja todo otra vez.

## Lo que todavía no hace solo
Personajes nuevos sin tocar código (hoy: sus medidas van en `fabricas/personajes/personaje.py` y se exportan con `--paso .08`), y que el director ponga a andar a alguien (el motor sí sabe: `pasos` en `proyecto.json`).
