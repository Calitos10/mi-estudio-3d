# el-cumple-de-paco

Encargo: comedia tierna y un poco triste. Vertical 1080 x 1920, 45 s, un narrador (Ricky, seco y cariñoso, sin reírse), español de España. Sin cuentas, logos ni marcas de agua. Calidad mínima: `ventana-404`. Recrea un vídeo anterior del usuario: mismos planos, orden, acciones y texto, con nuestro sistema. Si adjunta el vídeo, sirve para composición y ritmo, no para copiar el estilo.

Rama: `claude/el-cumple-de-paco`, creada desde `claude/happy-franklin-7pi6on`. No tocar ni mezclar `el-puente`, `el-submarino`, `el-armario`, `el-velorio`, las demás ni `main`.

Estado: paso 1 aprobado («Siii»: 49 s, portada propia, rótulo final fuera medio segundo antes). Paso 2 aprobado, con más nata en el plano 4. **Paso 3 entregado** (51 s, 1.147 caracteres de voz); pendiente de la opinión del usuario.

Idea: Paco, un pato, prepara su cumpleaños para 50.000 invitados y no ha contestado nadie. Cada seguidor ocupa una silla. La tuya ya tiene tu nombre.

## Guion (texto exacto del usuario; en `voz.json`, con tiempos e interpretación)
1. (0-5,1) Paco de frente, gorro y cara de cansado, sopla un matasuegras que se desenrolla y vuelve. La cámara gira a su lado, recorre la mesa y sube de golpe: mesa, sillas y globos hasta el horizonte, todo vacío. Paco de espaldas, pequeño, en la cabecera. Rótulo desde 1,5 s: «1 SEGUIDOR = 1 SILLA». «Paco cumple el jueves. Ha invitado a cincuenta mil. No ha contestado nadie.»
2. (5,1-9,4) Empuja una silla con el cuerpo hasta su sitio. Aérea (7,2): un puntito blanco junto a una fila infinita. De cerca (8,3): coloca bien una silla con el pico y la mira. «Ha puesto cincuenta mil sillas. Una a una. Por si acaso.»
3. (9,4-13,4) Infla un globo naranja que crece hasta taparlo casi todo. A ras de hierba (11,4): la fila infinita de globos y Paco asomando por un lado. Vuelta al globo (12,3): le explota en la cara. Caen los trozos y él ni se inmuta. «Ha inflado cincuenta mil globos. Él solo. Con el pico.»
4. (13,4-17,6) Vuelo a ras de la mesa, sobre una tarta rosa kilométrica, hasta Paco, que coloca una guinda con el pico. Se le cierran los ojos, da una cabezada y cae de cara en la nata. «Ha hecho una tarta para cincuenta mil. Lleva tres días sin dormir.»
5. (17,6-23,3) Con un lápiz en el pico, escribe en el cartel de una silla. Primer plano del cartel (20,7): un garabato ilegible. Paco de frente (21,7), con el lápiz en el pico; parpadea, se le cae y mira a un lado. «Y en una silla ha escrito tu nombre. Con su letra. Que es malísima. Porque es un pato.»
6. (23,3-29,9) Ensaya delante de una silla con un globo amarillo que tiene una cara pintada. Se peina con el ala, saluda y hace una reverencia. El globo gira despacio y le da la espalda. Paco se queda mirándolo. «Lleva toda la semana ensayando qué decir cuando llegues: «Hola. Gracias por venir.» Solo eso.»
7. (29,9-34,2) Atardecer naranja. De pie en su silla, junto a la tuya. Se acerca a las velas para soplar, se para, mira a los lados y se vuelve a sentar. Las velas siguen encendidas. «El jueves a las seis sopla las velas. Pero ha dicho que esperará un poco.»
8. (34,2-36,3) De espaldas ante la mesa infinita, al anochecer. Mueve la cabeza, buscando a alguien a lo lejos. «Por si alguien llega tarde.»
9. (36,3-38,8) Noche, luna grande y estrellas. El mismo plano, con Paco caído sobre la mesa, dormido. La luz cálida de las velas se apaga y queda solo el azul. «El año pasado también esperó.»
10. (38,8-40,8) De día otra vez, general con todo vacío. Rótulo: «SILLAS OCUPADAS: 0 DE 50.000». «Sillas ocupadas: cero.»
11. (40,8-42,5) Tu silla, con el cartel del garabato y un gorro encima. Detrás, Paco mirando a cámara. «La tuya sigue ahí.»
12. (42,5-45) Mismo encuadre que al principio. Mira a cámara, parpadea y sopla el matasuegras. Rótulo: «1 SEGUIDOR = 1 SILLA». Enlaza con el plano 1, en bucle y sin fundido a negro. «Sígueme... y te sientas.»

## Diseño
- Paco: pato blanco y redondo, pico y patas naranjas, ojos negros grandes con párpados medio caídos, gorro de rayas rojas y crema con pompón amarillo. Siempre serio. La emoción sale de párpados, cuello y pausas. Plumas y cuerpo con peso y pequeños rebotes.
- Pradera verde con briznas y margaritas, colinas suaves, nubes lentas. Mantel blanco, tarta rosa con nata y guindas, vasos y platos, sillas de madera, un gorro en cada silla, globos rojos, amarillos y verde azulado que se mecen a destiempo.
- Pocas piezas de calidad, repetidas por código con variaciones de color, giro y altura. De cerca, veta, brillo y costuras; de lejos, sencillas, sin que se note el cambio. La fila llega de verdad al horizonte.
- Nunca aparece ningún invitado. Solo Paco.
- Sillas ocupadas y texto del cartel, fáciles de cambiar en los datos, para poner después nombres reales.

## Luz, cámara, textos y sonido
- Día claro en 1-6 y 10-12, atardecer naranja en 7 y 8, noche azul con luna en 9. Paco se distingue siempre del fondo en un móvil.
- Vuelos rápidos para la escala, planos quietos para los gestos. Medio segundo de aguante tras cada gag. Más lenta del 7 al 9.
- Subtítulos en el tercio inferior, de una a tres palabras, blancos con borde oscuro, sin tapar la cara ni el cartel. Rótulos arriba, en blanco y amarillo.
- Música original, pequeña y torpe, de cumpleaños: pocas notas desde el atardecer, calla en el 9 y vuelve en el 12. Matasuegras desafinado, silla arrastrada, soplidos, explosión, golpe blando en la nata, lápiz, viento suave y grillos.

## Entrega
Vídeo, SRT, portada (Paco solo ante la mesa infinita y «0 DE 50.000»), texto de publicación, 3 a 5 hashtags y comentario para fijar («¿Te guardo silla?»). Al terminar, Paco, mesa y pradera a la biblioteca.

## Pasos (cada uno espera aprobación)
1) guion, caracteres y piezas; 2) Paco, mesa y un fotograma por plano; 3) grabar, dibujar y revisar todos los planos. Si algo no llega al nivel, decirlo y proponer alternativa.

## Propuestas (pendientes de respuesta)
- Duración: el texto tiene 623 letras. A la velocidad de Ricky (13,3 letras por segundo, medida en `ventana-404` y `capsula-666`, más un 8 %) ocupa unos 43,5 s. Con las pausas pedidas salen unos 49 s. Propuesta: 49 s, con el tiempo extra en los planos 1, 4, 5, 6 y 7.
- Plano 1: la cámara empieza en el lado de la mesa, mirando a Paco, con solo pradera detrás de él; al girar se descubre la fila.
- Bucle: el rótulo del plano 12 se va en el último medio segundo, porque el plano 1 empieza sin él.
- Portada: Paco de cara, con la mesa infinita detrás, para que se le vea la expresión en pequeño.
- «Tu silla» es siempre la misma: la primera a la derecha de Paco. El ensayo del plano 6 es ante otra.

## Prueba de tiempo (`prueba-tiempo/`)
Pradera provisional con el motor real, 1080 x 1920, tres procesos a la vez: cara de Paco 2,0 s por fotograma, subida al horizonte 1,6 s, vuelo sobre la tarta 1,8 s (la aérea, sola: 1,3 s). Cinco veces más hierba no cuesta más. Son 1.350 a 1.470 fotogramas: unos 15 min con estas piezas; con las buenas, calculado, de 20 a 30 min. La fila son 50.000 sillas de verdad, 25.000 por lado y 15,5 km: solo se dibujan las que se distinguen. Es un punto de partida, no el decorado bueno: falta color, las colinas son globos lisos y Paco son esferas. Para repetirla hay que copiar `pradera.js` a `motor/`, `escenario.json` a `biblioteca/escenarios/pradera-prueba/` y conectar `"vivo": "pradera"` en `motor/pagina.js`.
