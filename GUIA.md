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
- `categoria`: comedia, terror, misterio, romance, aventura, drama, anuncio, explicacion o epica. Decide luz de relleno, ritmo, cámara, color y música (`motor/estilos.json`).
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
- `reloj` pone la hora del reloj digital y el efecto `planta` la cambia. Efecto `luz` con `mudo`: sin golpe de apagón. Ruidos: `respira`, `latido`, `chispazo`, `subida`.
- Encuadre fino: `angulo`, `aire`, `nitido`, `pulso`. `rotulos`: texto pequeño.
- `bucle: true` y último plano con `mover: "llegar"`: acaba justo donde empieza el primero. `portada: {plano, t}`: fotograma de portada.

Vapor: `humos` en `escenario`, con el punto y la altura.

En la lista van también los `sitios` (dónde se sienta o está cada personaje), los `detalles` (objetos para primeros planos) y los planos `generales`. Hace falta fondo largo en las direcciones de cámara: otra habitación, una ventana.

Espacio y cámara libre (ejemplo: `proyectos/capsula-666`):
- `ritmo_voz` (1.08 = un 8 % más rápida): cambia la velocidad sin tocar la grabación ni gastar caracteres; los subtítulos la siguen. `musica` (solo con el estilo `espacial`): `inquieta` es el plano desde el que la música se vuelve tensa, `golpe` (`plano`, `t`) el momento al que suben los latidos y `fuerza` el volumen por plano.
- La música y los efectos bajan solos cuando hay voz (`"agacha": true` en el estilo).
- `plano: "libre"`: la cámara se escribe en `claves` (`t`, `pos`, `mira`, `foco`, `inclina`, `fov`) y pasa por esos puntos sin salirse. `dura` manda; `sigue: true` en una frase deja que continúe en el plano siguiente.
- `espacio` (motor en `motor/espacio.js`): `celdas` (`personas`), `cambios` de luz por cápsula, `olas`, `dentro`, `calcas` (`texto`, `mano`, `ojos`), `barras`, `conjuntos` (mover la nave), `fuego`, `nubes`, `ojo_de_buey`, `botones` y `fundido`. Una cápsula se nombra por `[columna, fila]`: así la 666 está siempre en el mismo sitio.
- Escenarios hechos de objetos: `repetidos` (rejillas y series), `conjuntos`, `universo` (cielo y planetas), `telones` y `brillos`. Los objetos salen de `decorado.py` con `"objeto": true` y van a `biblioteca/objetos`; con `lejos` se guarda además una versión ligera.
- Nave gigante (ejemplo: `proyectos/nave-estadio`): escenario `nave-estadio`, siempre con `plano: "libre"`, `pulso: 0` y `desenfoque` de .0009 a .002. `nave`: `luces` (`modo` sectores, centro, borde o todo; `color` azul, dorado, rojo o apagado; `inicio`, `fin`), `motores`, `puntos`, `claves` (moverla), `cesped` y `dentro`. `orbita`: sol, Tierra, planetas y luz. `torre` y `estelas`, aparte. Para posarla en otro lugar: `espacio.estadio`.
- La persona dormida de `capsula` se prepara antes con `node fabricas/personajes/posar.mjs fabricas/personajes/posturas/durmiente.json .cache/fab/durmiente.json`.
- `subtitulos: {estilo: "palabras", destaca: [...]}`: arriba, palabra a palabra y con recuadro azul. `cifras` en una frase cambia lo dicho por el número escrito.
- Móvil con `pantalla.tipo: "compartir"`: fotos de `biblioteca/objetos/movil/fotos`.

## Animales
Se esculpen con `fabricas/animales/escultor.py` (Python con `numpy==2.6.0` y `scikit-image==0.26.0`, sin Blender): `python fabricas/animales/escultor.py <leon|pollito|especial|lombriz>` tarda unos segundos y escribe `biblioteca/animales/<nombre>`. Cada animal es un archivo con sus formas, colores, pelo y huesos. `motor/animales.js` los dibuja: `cara` (boca, párpados, cejas, enfado, belfos), `galope`, `variante` (color, cicatriz) y manadas. Para verlos: `node fabricas/animales/hoja.mjs <hoja.json> <salida.png|.mp4>`; ejemplos en `proyectos/nugget/diseno`.

En un vídeo (ejemplo: `proyectos/nugget`): `escenario: "pradera"`, planos `"libre"` y estos campos:
- `elenco` (del guion): cada nombre con su animal (`es`), `escala`, `color`, `olla` y accesorios: `cinta`, `casco`, `gafas`, `capa`, `globos`, `signo`.
- `pradera` (de cada escena): `actores`, `manada` (`n`, `formacion`), `letreros` (`bocadillo`, `aviso`, `rotulo`, `corazon`, `duda`, `nombre`, `calendario`), `hierba` y `sombra`.
- Un actor lleva `quien`, `en`, `giro`, `entra` (`cae`, `plof`, `tierra`, `rueda`, `globos`), `sale`, `sube` (subirse a la olla de otro), `salto`, `corre` y `claves`: en cada `t`, cómo queda la `cara`, la `cabeza`, la `mira`, la `olla`... y el motor hace el camino con rebote.
- Izquierda del animal = +x; `camara: 1` hace que mire a cámara. Los carteles nunca suben hasta los subtítulos.
- Sonidos: entradas, salidas, saltos y carteles suenan solos (`"silencio": true` en la entrada lo quita). En `ruidos` hay además `estampida`, `rugido`, `pio`, `olla`, `grillos`, `redoble`, `choque`, `aire`...

Estilo `epica`: `musica.partes` cambia la música desde un plano (`{"desde": "p02", "modo": "epica", "fuerza": 0.6}`; modos `comica`, `epica`, `tension` y `final`) y `musica.calla` la corta en seco entre dos momentos (`desde`, `t`, `hasta`, `hasta_t`). En una frase, `pausas` (`[{"tras": "pío", "dura": 0.6}]`) mete silencio tras una palabra sin volver a grabar; los subtítulos la siguen.

## Caché
Los trozos dibujados se guardan en `.cache/planos` (máximo 3 GB; se borra lo más antiguo). Cambiar un guion redibuja solo los planos tocados; cambiar el motor o un decorado, todo lo que lo use. La caché no va al repositorio: en una sesión nueva se dibuja todo otra vez.

## Lo que todavía no hace solo
Personajes nuevos sin tocar código (hoy: sus medidas van en `fabricas/personajes/personaje.py` y se exportan con `--paso .08`), y que el director ponga a andar a alguien (el motor sí sabe: `pasos` en `proyecto.json`).
