# Progreso

- **Fase 0:** aprobada el 30-12-2026.
- **Fase 1:** aprobada el 30-12-2026, con la versión 1 de la voz.
- **Fase 2:** aprobada el 30-12-2026 (`proyectos/la-llamada`).
- **Fase 3:** el usuario da por buenas animación, luz y colores. Pide más cine: profundidad, posiciones y cámara (reglas al final de `PLAN.md`).
- **Fase 4a:** aprobada (`la-escalera-cine`). Es el nivel de referencia para todos los vídeos, con decorados distintos.
- **Fase 4b:** aprobada (`planta-menos-tres`, 48 s).
- **Fase 5:** aprobada (`el-ultimo-donut`, comedia de 32 s).
- **Fase 6:** aprobada (`anuncio-cafe-lunes` y `por-que-el-cielo-es-azul`).
- **Fase 7:** aprobada. `PLAN.md` está completo.
- **Rama:** `claude/confident-cerf-zi32re` sale de `main` y añade `claude/happy-franklin-7pi6on` (`ventana-404`, `capsula-666` y `nave-estadio`). `nugget` sigue en su propia rama (`claude/confident-hypatia-a7hn9d`): no tocarla. `main` no se cambia sin permiso.

## Siguiente paso
Vídeo `ascensor-dia-1` (comedia romántica por capítulos, 59,6 s, 25 cortes): los cuatro pasos hechos y entregado; **a la espera de la opinión del usuario**. Voces: ascensor Juanjo, Vega Marisa, Óscar Mateo, narrador Ricky. Se rehace con `node estudio.mjs crear ascensor-dia-1` (unos 45 min, sin gastar voz). Voz gastada: 1.816 caracteres.
- Paso 4: 9 frases a la primera; cortes ajustados a la voz; `motor/gags.mjs` (20 efectos, 2 ambientes y música por piezas); `trozos` (tartamudeo y voz «a sopa» sin gastar); `portada.escena`; orden `sonido`. 46 pruebas bien. Sonido medido y transcrito, sin escuchar.
- Corregido al revisar el vídeo a tamaño real: dedos a través del móvil, fideos que no llegaban a la boca, visera dentro de la sopa, ojos entreabiertos al dormir, reflejo azul junto a los labios de Vega y «CONTESTA» sobre los botones del móvil.
- Siguiente capítulo: lo que gane en los comentarios (CONTESTA o CORTA LA LUZ). Decorado, personajes, voces y marcadores se reutilizan.
- Decorado: `fabricas/escenarios/decorado.py decorados/ascensor-cuarto.json --hornear <carpeta> --tam 1 --muestras 28` (unos 20 min). Un cambio solo de cámara, luces de personajes o puestos se hace en su sección `escenario`, sin hornear.
- Nuevo en el motor: `motor/utileria.js`, `motor/vinetas.js`, `motor/poses.json`, personajes en otra planta o tumbados (`marco`), monitor en directo, pantalla partida, marcadores con memoria y subtítulos `comedia`. Explicado en `GUIA.md`.
- Cuidado con el tubo: con punta redonda y mojado parecía otra cosa. Dejarlo hueco, a rayas y con su letrero.
- Nuevo: personajes de cara elástica (`elastico` en `personaje.py`), con 9 deformaciones más, pupilas que cambian, 11 gestos exagerados en `motor/actores.js`, rebote al cambiar de gesto, gafas que se empañan (`empana`) y tres manos: `agarre`, `tubo` y `puntero`. Los personajes antiguos salen idénticos.
- Nuevo: `motor/comedia.mjs` (balada con saxo y trastada de pizzicato y tuba), unida al montaje por `motor/gags.mjs`.

Vídeo `ventana-404` (ciudad de noche, 53,6 s, 11 planos): los tres pasos hechos y entregado; a la espera de la opinión del usuario. Encargo en `prompt.md`; frases en `voz.json`; se rehace con `node estudio.mjs crear ventana-404` (unos 32 min, sin gastar voz).
- Voz gastada: unos 1.975 caracteres. El guion son 1.233; el resto, tomas descartadas: «Tú.», que `eleven_v4` repetía (se recortó la toma buena, como en `capsula-666`), unos 340 por llamar dos veces al control con esa frase sin arreglar, y una toma en la que decía «mea» por «vea».
- Hecho: `motor/ciudad.js`, escenario `ciudad` y 16 piezas en la biblioteca, botones con iconos nuevos, subtítulos con tamaño ajustable (`tam`, `max`), torres escalonadas, siluetas anónimas (`oculta` quita partes, `ojos` brillan, `corta` las corta en la repisa), estilo `ciudad` con música que se corta en seco (`musica.calla`) y siete sonidos nuevos (medidos, sin escuchar).
- Revisado en movimiento: vuelos entre torres, tren, oleada, amanecer, giro de cabeza y unión del final con el principio, sin atravesar paredes ni parpadeos. 39 pruebas bien.
- Cambio pedido por el usuario tras verlo: en la ventana «TÚ» se ve a la persona a color (Leo, que sonríe y saluda) y la habitación es más amarilla (`tinte`). De paso: sin franja negra sobre la repisa de ladrillo (`tapa` en `objeto.json`) y casetas de azotea con chapa y rejilla.
- La silueta de la 404 y la de la última ventana siguen a oscuras (modelo de Tomás), porque son la figura de miedo.
- Unión de ramas: 9 archivos con choques, resueltos conservando lo de las dos partes. 7 fotogramas de `capsula-666`, `nave-estadio` y `cuatro-platos` idénticos a los de sus ramas.

Vídeo `capsula-666`: terminado; al usuario le encanta y es la referencia de `ventana-404`. 53,5 s, 10 planos, sin ninguna marca. Decorados y voz aprobados.
- Gastado en voz: 1.863 caracteres. El guion son 1.308; el resto son tomas descartadas: 369 por un fallo del control (corregido) y 186 de «¿Y quién duerme ahí dentro? Tú.», que `eleven_v4` repetía. De la última toma se recortó la parte buena.
- Nuevo: 6 escenarios y 8 objetos en la biblioteca, cámara libre, subtítulos palabra a palabra, `ritmo_voz`, música espacial con giro inquietante y tensión hasta un golpe, música que baja con la voz, y sonidos de nave, motores, barras y golpe (sin escuchar, solo medidos).
- Aprendido: conviene mirar de cerca los detalles pequeños (ojos, letras) antes del dibujo completo; un cambio en `motor/*.js` del navegador obliga a dibujarlo todo. El vídeo entero tarda unos 22 minutos.

Vídeos nuevos a partir de la idea del usuario, según `GUIA.md`. Primero el guion, y esperar su aprobación antes de gastar voz.

## Vídeo «cuatro-platos» (aprobado)
- Paso 1, guion de 18 planos y 51 s: aprobado (en `proyectos/cuatro-platos/guion-aprobado.md`). «Amparo, no empieces» en lugar de «Abuela».
- Paso 2: Amparo, Leo y el decorado `comedor` hechos. Pendiente de que el usuario los apruebe y elija voces en `muestras-voz/`.
- Paso 2 aprobado: Amparo con la voz de Tete y Leo con la de Diego.
- Paso 3, aprobado: voces grabadas (9 tomas, comprobadas por transcripción), `guion.json` (18 planos, 54,4 s) y un fotograma por plano en `proyectos/cuatro-platos/diseno/planos.jpg`. 31 pruebas bien.
- Paso 4, vídeo terminado y aprobado: 54,5 s, 1080x1920, -14,4 LUFS, 31 pruebas bien. Revisado con fotogramas de los 18 planos y con medidas de sonido. Se bajaron lluvia, trueno, zumbido y música, que tapaban las voces, y se eligió otra portada porque Tomás parpadeaba. Personajes y comedor, en la biblioteca. Límites: en el plano 15 la cara de Leo es pequeña; comen con gestos pequeños, sin coger los cubiertos.
- Para el paso 4: color de la boca por dentro y gesto de Amparo en p12, gotas y paisaje de la ventana en p08, y revisar en movimiento parpadeos, manos, foco de p06 y relámpago. Los sonidos nuevos (lluvia, trueno, cubierto, reloj, grave) están programados pero no mezclados todavía. No pasar `revisar` completo sin necesidad: tarda más de 8 min; mejor `revisar <proyecto> p03`.
- Corregido en el motor: el primer fotograma de cada tramo salía sin sombras de los personajes. Los vídeos anteriores no se han vuelto a dibujar.
- `comedor-foto.jpg` es una imagen del motor hecha con la lista `comedor-navidad.json`.

## Vídeo «3:07» (reel de miedo)
- `a-las-3-07` y `a-las-3-07-b`: 27,7 s, 10 planos, dos ganchos que solo cambian en los 3 primeros segundos. Aprobado por el usuario. 231 caracteres.
- Nuevo: decorado `cocina-noche` (cocina con pasillo largo, 4 luces), móvil apoyado con chat, audio, grabación y reflejo, reloj digital, voces por móvil y por pasillo, figura de fondo, rótulos, portada elegida y final en bucle.
- Límite: Nora no puede sostener el móvil; se apoya en una taza.

## Vídeo «nave-estadio»
- Pasos 1 y 2 aprobados. Paso 3: vídeo completo montado desde `guion.json` y dibujado (12 planos, 58,3 s). Pendiente de la aprobación final del usuario. Voz: 181 caracteres; el resto se reutiliza de `capsula-666`.
- Nuevo: escenario `nave-estadio`, que se dibuja en directo, sin Blender (`"vivo": "orbita"`). `motor/estadio.js` (nave, gradas por sector, fila y color, motores, torre) y `motor/orbita.js` (espacio, Tierra, planetas con anillos, estelas).
- Nuevo en el motor: `orbita`, `nave`, `torre` y `estelas` se escriben en `guion.json`; `fundido` también en escenarios en directo; sin motas al ver la nave de lejos; los subtítulos por palabras no acaban en artículo ni preposición.
- Aprendido: en planos enormes el desenfoque debe ser muy bajo (.0009 a .002) o la nave parece una maqueta.
- Comparte cápsulas, 666, ventanal, planetas, desierto, móvil, botones y 13 frases con `capsula-666`, que se hace en otra rama. Buscar allí antes de fabricar nada.

## Resultado de la fase 7
- Prueba desde cero: repositorio descargado en una carpeta vacía, `npm ci` (2 s) y vídeo completo `por-que-el-cielo-es-azul` sin gastar voz. Sonido idéntico al aprobado; imagen indistinguible, no idéntica bit a bit (PSNR medio 58 dB, mínimo 50).
- Averías provocadas durante ese vídeo: con el navegador caído, repite el trozo solo; con el programa cortado, sigue donde estaba al repetir la orden.
- `crear` replanifica siempre desde `guion.json` y comprueba que existe todo antes de gastar voz. `comprobar` repasa la sesión sin gastar.
- 18 guiones rotos a propósito: los 18 dan un mensaje claro en español. Antes, tres soltaban un error interno y dos se aceptaban sin avisar.
- Caché con límite de 3 GB. Repetir un vídeo sin cambios: 1 min 10 s. Dibujar 36 s desde cero: unos 20 min.
- Un fotograma de cada tres planos de los 10 proyectos antiguos: se siguen dibujando con el motor actual.
- `fabricas/preparar.sh` instala Blender para Python en menos de un minuto. `npm test`: 26 de 26.
- Límites: los de `GUIA.md` (personajes nuevos y andar no son automáticos). Comedia, anuncio, explicación e intriga se han visto en vídeo; el resto de categorías solo pasa pruebas.

## Resultado de la fase 6: explicación
- `por-que-el-cielo-es-azul`: 36 s, 7 planos, decorado nuevo `azotea` con dos luces horneadas (día y atardecer). 637 caracteres, más una frase regrabada porque la voz carraspeaba.
- Motor (`motor/luz.js`): cielo que cambia, prisma y granos de luz. La luz que deja un plano sigue en el siguiente.
- Arreglado para todos: de pie, las rodillas ya no quedan dobladas.
- Límite: los granos de luz son un dibujo para entender la idea, no una simulación física.

## Resultado de la fase 6: anuncio
- `anuncio-cafe-lunes`: 21 s, 6 planos, decorado nuevo `cafeteria`, marca inventada. Mismo motor: guion en datos y categoría `anuncio`.
- Piezas nuevas del catálogo: barra, taburete, máquina de café, paquete con marca, granos, azulejos, pizarra y rótulo. Motor: vapor, cara `dormido`, reposapiés, ambiente `cafeteria`.
- Arreglado para todos los vídeos: la camiseta de Tomás asomaba por la axila, las juntas del suelo dejaban ver el fondo, las tazas no enseñaban el café.
- Una frase salía con tartamudeo («Ca-Café») y se regrabó.

## Resultado de la fase 5
- `el-ultimo-donut`: comedia de 31,7 s, 12 planos, decorado nuevo `cocina`. Sale entero de `guion.json`; `proyecto.json` no se tocó a mano. 376 caracteres, todas las frases correctas a la primera.
- Nuevo: `motor/director.mjs` (planos, cámaras, luces, gestos y tiempos), `motor/estilos.json` (8 categorías), `motor/musica.mjs`, revisor (`node estudio.mjs revisar`) y decorados por lista de piezas (`fabricas/escenarios/decorado.py`).
- Motor: piezas que aparecen y desaparecen, masticar, glaseado en la barba, sombras finas en los detalles, desenfoque sin trama en bordes claros, y el pico de sonido se mide ya comprimido (la primera mezcla se pasaba: -0,22 dBTP).
- Comprobado: control de calidad bien (pico por debajo de -1 dBTP), `npm test` 21 de 21, transcripción del vídeo final igual al guion, fotogramas de los 12 planos revisados. Render: unos 30 min. Horneado: menos de 10 min.
- Límites: solo se ha hecho vídeo completo de la comedia; las otras siete categorías pasan las pruebas de guion, pero no se han visto. El director no hace andar a los personajes. No hay personajes nuevos automáticos. Los dedos no señalan por separado (señala con la mano abierta). En p06 asoma una marca mínima de piel en la manga.

## Resultado de la fase 4b
- `planta-menos-tres`: 11 planos, 48 s, dos decorados nuevos: `oficina` y `sotano` (ascensor y garaje en uno solo, para que las puertas se abran de verdad). Sin caracteres nuevos: usa las voces ya aprobadas.
- Fabricar un decorado: `python fabricas/escenarios/planta.py <oficina|sotano> --hornear carpeta --tam .72 --muestras 10` (unos 10 min cada uno; `--tam .35 --muestras 8` para probar en 2 o 3 min). Después se copian los `.exr` y `modelo.glb` a `biblioteca/escenarios/<nombre>`; `escenario.json` se escribe a mano.
- Capas de luz libres (`motor/capas.js`): `escenario.json` lista `capas`, y cada malla tiene un mapa por capa. En el guion: `ambiente` (nivel de cada capa) y efecto `luz` con `capa`, `a` y `falla`. Las luces del plano siguen a una capa con `con`.
- También nuevo: `espejos` (suelo con charcos, mármol, espejo de pared), `niebla`, `sala` (qué zona se refleja en el metal), marcador del ascensor (`planta` y efecto `planta`), piezas que se deslizan (`tipo: deslizar`, `mueve`), voz `por: interfono`, `sonido` de ambiente por plano y sonidos de puertas, timbre, interfono y apagón.
- Comprobado: control de calidad bien (-15,3 LUFS, pico -1,0 dBTP), `npm test` 17 de 17, transcripción de la mezcla igual al guion, fotogramas de los 11 planos revisados. Render completo: unos 35 min.
- Límites: los dedos no se doblan por separado; las piernas al andar son algo rígidas; el borde bajo del jersey hace una punta sobre el pantalón; el hombre del garaje se queda en penumbra a propósito.
- Mirando hacia -z la derecha de la pantalla es +x; mirando hacia +z es -x.

## Resultado de la fase 4a
- El usuario enseñó como referencia un vídeo de terror en un metro (grabación de pantalla, no guardada en el repositorio). Solo se tomó el lenguaje: planos de 2 a 5 s, algo cerca y fondo largo desenfocado, encuadre descentrado, detalles, punto de vista y cámara con motivo. No copiar personajes, guion ni imágenes.
- `pasillo-largo` (`pasillo_noche.py --fondo si`): 7,4 m, filmable en los dos sentidos; luz en tres capas (luna, rendija, lámpara). Unos 19 min de horneado.
- Motor: `camara.claves` (recorrido con `pos`, `mira`, `foco`, `fov`, `inclina`), `desenfoque`, `polvo`, `ambiente`, reflejo del suelo, sombras de los personajes en el decorado, efecto `lampara` con `falla`.
- Personajes: cuerpo entero con esqueleto. `pasos` (andar), `manos` (llevar una mano a un punto), `tronco`, `sentado`, `hasta` (desaparecer). Dos formas de mano: `relajada` y `abierta`.
- Ojo: mirando hacia +z la derecha de la pantalla es -x. En `cabeza`, `tronco` y `mira`, giro positivo es hacia la izquierda del personaje.
- `la-escalera-cine`: 22,4 s, cinco planos, control de calidad bien (-15,0 LUFS, pico -1,5 dBTP), `npm test` 15 de 15, transcripción final correcta, 0 caracteres nuevos. Render: unos 2 s por fotograma, más de 20 min en total.
- Límites: Nora anda poco y de espaldas; las manos no mueven los dedos; el cuadro del fondo está vacío; al desenfocar a Nora sus ojos quedan como dos manchas claras. Si se repiten `la-escalera` o `prueba-nora`, saldrán con los cuerpos nuevos.

## Resultado de la fase 3
- `node estudio.mjs crear la-escalera`: 15,0 s, tres planos (los dos juntos, Tomás, Nora). Control de calidad bien (-14,8 LUFS, pico -1,6 dBTP). `npm test`: 14 de 14. La transcripción de la mezcla final dice el guion completo.
- Mismos modelos en todos los planos, así que cara, pelo y ropa no cambian. Ropa con textura de punto en `motor/actores.js`.
- Voz: 0 caracteres nuevos (se reutilizan las tomas de la prueba de voces).
- Límites: sin manos y los brazos no se mueven (no encuadrar por debajo de la cadera); arruga leve sobre el ojo al parpadear; no caminan; sin música ni efectos de sonido en esta escena.
- `prueba-nora` se hizo con el jersey liso: si se repite, saldrá con el nuevo.

## Resultado de la fase 2
- `node estudio.mjs crear la-llamada`: 10,2 s, dos planos. Control de calidad bien (-15,1 LUFS, pico -1,5 dBTP). `npm test`: 12 de 12.
- Escenario `pasillo-noche`: luz en dos capas (luna y rendija) limpias de ruido, así la rendija puede parpadear y los pies taparla. Objeto `mano-movil` con pantalla de llamada dibujada desde el guion.
- La mano, el móvil y el escenario son diseños propios; de la referencia solo se tomó el nivel de luz y materiales.
- Tres trozos (156 de 306 fotogramas) dibujados otra vez desde cero: imagen idéntica. `prueba-minima` sigue dando el mismo archivo que se aprobó.
- El render usa hasta 3 procesos a la vez: unos 3 min 30 s para 10 s de vídeo.
- Voz: 161 caracteres, tres tomas correctas a la primera. En la mezcla final se transcribe el texto completo.
- Límites: la mano tiene una sola postura (no mueve los dedos) y la sombra de los pies es sencilla.

## Resultado de la fase 1
- `npm test`: 8 de 8. Control de calidad del vídeo: todo bien (6 s, 1080 x 1920, -14,4 LUFS, pico -1,6 dBTP).
- Subtítulos: comparados con una transcripción de ElevenLabs, la segunda frase coincide con 0,08 s de diferencia en las dos versiones. No se leen las etiquetas.
- Una tercera toma se descartó: la voz repetía «Yo, yo». Falta automatizar esa comprobación.
- Repetición (medida con la primera voz): con los fotogramas dibujados otra vez desde cero y la misma voz guardada, el MP4 sale idéntico byte a byte. Los trozos `.mkv` temporales sí difieren, solo en identificadores internos.
- Gasto: 333 caracteres de voz, más la transcripción de unos 13 s de audio. El render tarda unos 2 min 40 s.
- Defecto visible: el subtítulo toca la pieza metálica de arriba de la puerta. Corregir en la fase 2, junto con el grano.

## Datos confirmados por el usuario
- Modelo `eleven_v4`, con entonación, sentido y contexto en cada frase.
- ElevenLabs: plan Starter (de pago).
- Voz elegida: `yv3vt90rgveHul7WsJb3`. La cuenta puede usarla. ElevenLabs la describe como español peninsular, hombre de mediana edad.
- Clave: solo como secreto de red del entorno o en ELEVENLABS_API_KEY. Nunca en archivos ni en el chat.

## Para continuar en otra sesión
1. Leer `PLAN.md`, sobre todo las decisiones (apartado 4).
2. Los archivos de `pruebas/fase0/` son el código de las mediciones, con rutas del entorno original. No son el motor.

## Aprendido
- Blender en una sesión nueva: `python3 -m venv` fuera del repositorio y `pip install bpy==5.3.1 scikit-image` (Python 3.13). Solo hace falta para fabricar piezas, no para hacer vídeos.
- El compositor de Blender necesita tarjeta gráfica; el ruido se quita con el limpiador de Cycles (`limpiar` en `pasillo_noche.py`).
- Horneado de `pasillo-noche`: `--muestras 40 --tam 1366`, unos 8 min. Con `--tam 2048 --muestras 64` pasa de media hora. Usar `--vista` para probar.
- Los mapas EXR van con la V al revés respecto al modelo.
- La luz horneada se guarda en HDR con la curva sRGB aplicada: hay que pasarla a lineal al leerla o sale lavada.
- Rhubarb: compilar con Boost, CMake 3.30 o superior y `-DCMAKE_POLICY_VERSION_MINIMUM=3.5`; los modelos van en `res/sphinx` junto al programa.
- Chrome sin gráfica: `--use-angle=swiftshader --enable-unsafe-swiftshader`.
