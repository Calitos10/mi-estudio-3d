# nave-estadio

Encargo: rehacer en 3D el vídeo original del usuario, con el mismo guion, orden, ritmo y planos. Vertical 1080 x 1920, unos 56 s, un narrador (Ricky). Calidad mínima: `la-escalera-cine` y `a-las-3-07`.

Estado: **paso 2 a medias**. Guion aprobado; puede llegar a 60 s. Hechos y enseñados los planos de la nave (1, 2, 3, 7 menos el desierto, 8, principio del 9 y 13) y dos muestras de voz (181 caracteres). Faltan los que usan piezas de `capsula-666`: 4, 5, 6, 7 (desierto), 9, 10, 11 y 12. `encuadres.json` guarda cámara, luz y momento de cada fotograma enseñado (`_t`), para pasarlos al guion.

- **Sin marcas** en ningún plano ni en la portada: ni cuentas, ni arrobas, ni logos, ni marca de agua, ni título de canción. El original lleva varias; no se copian.
- Texto, tiempos e interpretación: `voz.json`. Los números van en letra para la voz y en cifra en el subtítulo (100.000, 10.000, 666). El revisor de tomas debe dar por iguales «cien mil» y «100.000».
- De las 14 frases, 13 son idénticas a las de `capsula-666` (rama `claude/admiring-cray-vhfi7i`), etiquetas incluidas: copiar sus audios. Solo la primera es nueva.
- Subtítulos arriba y centrados: palabra dicha en blanco, anteriores atenuadas, recuadro azul en NOMBRE, MOTORES, DESPEGAMOS, PLANETA, DICHO, 666 y DESPIERTE. Ningún botón los tapa.
- Los botones del plano 10 se van al empezar el 11, para que se vean los ojos.
- Final: la nave se aleja, un punto rojo parpadea (la 666) y fundido a negro sin texto.
- Persona dormida: tumbada, pelo claro, jersey azul. Si no queda bien, silueta tras el cristal y avisar.

## Nave
- Campo de tamaño real y 100.000 cápsulas de unos 2,6 m: salen 190 filas y unos 640 m de diámetro, con proporciones parecidas a las del original.
- La 666 va en el anillo de arriba, junto al ventanal: así su punto rojo se ve a través de la cúpula en el plano 13.
- Prueba de tiempo (30-12-2026, 1080 x 1920, tres procesos, con el acabado del motor, piezas de prueba): gradas de lejos 0,46 s por fotograma; de cerca, con 4.670 cápsulas de volumen, 1,1 s. De lejos, 100.000 cápsulas con volumen tardan un 38 % más que dibujadas en la superficie y se ven casi igual.
- Problema visto: de lejos, 100.000 puntos encendidos se funden en una mancha lisa. Solución: agrupar las filas en anillos con pasillos oscuros y variar el brillo de cada cápsula.

## Pasos
1) guion, caracteres y piezas; 2) decorados, un fotograma por plano junto al original y dos muestras de voz; 3) grabar, renderizar y revisar (luz, legibilidad, la 666 siempre en su sitio, ninguna marca). Cada paso espera aprobación. Al final, decorados a la biblioteca.

Entrega: vídeo, SRT, portada con la nave encendida sobre la Tierra, texto de publicación, 3 a 5 hashtags y comentario para fijar («¿Ventanas, motores o la 666?»), todo aparte del vídeo.

## Decisiones del usuario
- Nave y las dos muestras de voz: aprobadas. Planos 2 y 8 con la cámara a la altura del original.
- El vídeo puede llegar a 60 s. No grabar más voz ni renderizar hasta que apruebe los fotogramas de todos los planos.
- Movimiento de los planos 1 y 2 probado en pequeño: de luces a cápsulas no hay salto. Recorrido: baja de (0,700,1130), cruza la cúpula por (48,350,470), entra hasta (14,146,208) y vuelve.
- Boceto en movimiento de los planos 1 y 2: aprobado. Sonidos aprobados a este volumen: `estadio` .16, `gradas` .30 (8 golpes, 1,8 s), `gradas_fuera` .5 en 5,95 s. `motores` hecho, sin escuchar todavía por el usuario.
- Piezas de «capsula-666» integradas. Fotogramas de los planos 4, 5, 6, 7 (desierto), 9, 10, 11 y 12 hechos y enviados: pendientes de aprobación. La 666 es siempre la casilla [14, 6] de `pared-capsulas`, junto al ventanal.
- La nave posada en el desierto se pone con `espacio.estadio` (`posarEstadio` en `motor/orbita.js`).
- Voz completa: 13 de las 14 frases tienen las mismas palabras que en «capsula-666» y se reutilizan (copiadas en `audio/`). No hay que grabar nada más. Falta que el usuario apruebe los planos para renderizar.
