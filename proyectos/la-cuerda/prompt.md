# la-cuerda

Encargo: una cuerda baja al fondo del mar y cada seguidor añade un metro, pero abajo alguien tira. Aventura marina que acaba en intriga. Vertical 1080 x 1920, 45-50 s, español de España, un narrador (Ricky). Sin cuentas, logos ni marcas de agua. Calidad mínima: `ventana-404`.

Estado: paso 1 aprobado, con las cuatro propuestas. **Paso 2 entregado, pendiente de aprobación**: un fotograma por plano en `diseno/planos.jpg` y prueba de la cuerda en movimiento. No se ha gastado voz.

## Guion (texto exacto del usuario; en `voz.json`, con tiempos, interpretación y números en letra)
1. Gancho (0-5). Barquita desde arriba en un mar negro e inmenso. La cámara cae hasta el agua: la cuerda que cuelga es ridículamente corta. «Esta cuerda tiene que llegar al fondo del mar. Y solo mide un metro.»
2. (5-10) Otro trozo se anuda solo. Cuelga una chapa de latón; se graba un nombre. Se suman más, cada vez más rápido. «Cada persona que me sigue añade un metro, con su nombre en una chapa.»
3. (10-13) Una chapa en blanco gira hacia la cámara y se graba «TÚ». «¿Quién ata el siguiente? Tú.»
4. (13-25) Caída continua siguiendo la cuerda, con contador de metros: el azul se apaga hasta el negro; un gran barco hundido cubierto de óxido; el suelo de una fosa. «Con mil metros, desaparece la luz del sol. Con 3.800, pasamos junto al Titanic. Y con 11.000, tocamos el punto más hondo del planeta.»
5. (25-28) La cuerda toca el fondo y levanta arena. Silencio. «Ahí debería acabarse el viaje.»
6. (28-36) Agujero perfectamente redondo en el suelo. La cuerda sigue bajando por él. Se para. Tres tirones secos desde dentro, y todas las chapas tintinean. «Pero en la prueba de anoche siguió bajando. Y luego tiraron. Tres veces.»
7. (36-41) Arriba, en la barca, la cuerda tensa. Dos carteles: SUBIRLA (ámbar) y MÁS CUERDA (azul). La barca se inclina un poco más. «¿Qué hacemos: la subimos o damos más cuerda? Elige en comentarios.»
8. (41-46) La cuerda empieza a subir, chapa a chapa. «Sígueme y añade tu metro. Necesitamos saber quién tira.»
9. (46-49) Sale el extremo: alguien ha atado la suya, negra y viejísima, con un nudo perfecto. Un tirón. Corte seco, en bucle con el principio.

## Diseño
- Barca de madera pequeña con un farol. Cuerda gruesa de cáñamo, con fibras y nudos visibles de cerca. Chapas de latón gastado.
- Pocos tramos de cuerda de calidad, repetidos por código. Oscila como algo que cuelga en el agua, sin atravesarse.
- Barco hundido sin nombre visible y con diseño aproximado. Partículas, burbujas y algún pez de las profundidades, pocos y de paso.
- Nunca se ve quién tira. Nombres inventados y fáciles de cambiar en los datos.
- Luz: luna en la superficie, azul que se apaga al bajar y, abajo, solo una linterna atada a la cuerda. La cuerda se distingue siempre en un móvil.
- Cámara: la bajada del plano 4 parece una sola toma y acelera. Desde el fondo, lenta y casi quieta.
- Subtítulos arriba, palabra a palabra y grandes. El contador, abajo y sin tapar nada.

## Sonido
Música original que se va quedando sin notas según baja y desaparece en el plano 5. Agua, crujido de cuerda, chapas y tres tirones muy graves.

## Entrega
Vídeo, SRT, portada con la cuerda entrando en el agujero, texto de publicación («Vamos por el metro 1.»), 3 a 5 hashtags y comentario para fijar («¿SUBIRLA o MÁS CUERDA?»). Al terminar, el mar y la cuerda a la biblioteca.

## Pasos (cada uno espera aprobación)
1) guion, caracteres y piezas; 2) un fotograma por plano y prueba corta de la cuerda moviéndose; 3) grabar, dibujar y revisar.

## Propuestas (aprobadas)
- Plano 6: los tres tirones suenan después de «Tres veces», sin voz encima.
- Plano 6: el contador sigue sumando por debajo de 11.000 dentro del agujero y se clava con el primer tirón.
- Bucle: el tirón del final corta a la barca del principio, todavía balanceándose y con ondas alrededor.

## Prueba de tiempo (`prueba-tiempo/`)
Agua provisional con el motor real, 1080 x 1920, tres procesos a la vez, por fotograma: superficie desde arriba 1,53 s; a ras de agua 1,30 s; bajo el agua con haces de luna 1,36 s; cuerda de cerca 1,32 s; fondo con linterna 1,56 s. Sin barca, chapas, barco hundido ni peces. Para repetirla: copiar `mar.js` a `motor/`, `escenario.json` a `biblioteca/escenarios/mar-prueba/` y enlazar `"vivo": "mar"` en `motor/pagina.js`. Ya no hace falta: el mar bueno está en `motor/mar.js`. Fallos vistos entonces: dientes de sierra entre los cabos de la cuerda de cerca, mar demasiado azul y claro para «negro e inmenso» y pared del agujero demasiado plana.
