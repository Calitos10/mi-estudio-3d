# ventana-404

Encargo: vídeo nuevo con la calidad, ritmo, voz, estructura y subtítulos de `capsula-666`, con otra historia y otro decorado: una ciudad de noche. Vertical 1080 x 1920, 50-55 s, un narrador (Ricky), español de España. Sin cuentas, logos ni marcas de agua.

Estado: **paso 1 entregado, pendiente de aprobación** (guion por planos, caracteres y piezas que faltan). No se ha gastado voz.

## Guion (texto exacto del usuario; en `voz.json`, con tiempos, interpretación y números en letra)
1. Gancho. Vuelo entre rascacielos gigantes, a oscuras; la cámara sube y la ciudad no se acaba. «Esta ciudad tiene 100.000 ventanas y no hay ni una encendida.»
2. Calles vacías, farolas apagadas, tren parado en un puente. «Lleva años a oscuras, y no amanecerá hasta que se enciendan todas.»
3. Fachada negra; se enciende una ventana ámbar con una silueta. «¿Y quién enciende la primera? Tú.»
4. Acercamiento: en el cristal se escribe «TÚ»; alrededor se encienden más. «Cada persona que me sigue enciende una ventana, con su nombre en el cristal.»
5. La cámara se aleja y las luces se apagan en oleada. «Y ahora mismo está todo apagado.»
6. Farolas calle a calle; el tren arranca y cruza; sale el sol y la ciudad brilla. «Con mil, vuelven las farolas. Con 10.000, arranca el último tren. Y con 100.000, amanece.»
7. Corte a la noche. Silencio. «Bueno... todo apagado no.»
8. Todo a rojo. Ventana encendida con el 404. La cámara baja: edificio de tres plantas y la ventana flotando sobre el tejado. «La 404 ya estaba encendida. Está en la cuarta planta. Y ese edificio solo tiene tres.»
9. General con tres botones, uno a uno, bajo «Elige en comentarios»: EL ÁTICO (azul), LA ESTACIÓN (naranja), FRENTE A LA 404 (rojo). «Dime en comentarios dónde vives: en el ático, junto a la estación o enfrente de la 404.» La silueta de la 404 cambia de postura al fondo.
10. De cerca, silueta inmóvil tras la 404; gira la cabeza hacia la cámara. «Sígueme y enciende la tuya antes de que te vea.»
11. La 404 se apaga. Un segundo a oscuras. Se enciende otra ventana, mucho más cerca. «Y mándaselo a quien quieras tener de vecino.» La luz se apaga y enlaza con el principio.

## Decorado, luz y cámara
- Rascacielos sencillos y muy altos, de anchos distintos, con cornisas, balcones y azoteas; metal y ladrillo oscuros, niebla baja. Pocos módulos de fachada, de calidad, repetidos por código. De lejos, punto de luz; de cerca, marco, cortina e interior.
- El edificio de la 404 se reconoce siempre: tres plantas entre torres enormes y la ventana flotando justo encima.
- Azul frío al principio, ámbar para los seguidores, dorado al amanecer, rojo desde la 404.
- Cámara siempre en movimiento y con motivo; alterna escala enorme y detalle.

## Mejoras respecto a capsula-666
Subtítulos algo más grandes y nada importante detrás; plano de los botones vivo; sin segundos oscuros al final.

## Sonido
Música original, misteriosa y emotiva, que crece hasta el amanecer y se corta en seco en el plano 7. Viento, clic de cada luz, oleada eléctrica, tren, zumbido de bombilla en la 404 y golpe cuando se gira.

## Entrega
Vídeo, SRT, portada con la 404 flotando, texto de publicación, 3 a 5 hashtags y comentario para fijar («¿Ático, estación o frente a la 404?»). Al terminar, la ciudad a la biblioteca.

## Pasos (cada uno espera aprobación)
1) guion, caracteres y piezas; 2) ciudad y un fotograma por plano; 3) grabar, dibujar y revisar.

## Propuestas pendientes de su visto bueno
- «A oscuras» (planos 5, 7 y 11) = ventanas apagadas con luz de luna, nunca pantalla negra.
- Tiempos: el plano 6 cede 1 s al 8; el plano 10 pasa a 3,5 s y el 11 a 4,5 s. Total, 54 s.
- Plano 9: cada botón enciende su sitio en la ciudad (ático azul, estación naranja, 404 roja).
- Bucle: el último fotograma es el mismo encuadre que el primero; la última ventana está en la torre más cercana.

## Prueba de tiempo (`prueba-tiempo/`)
Ciudad provisional con el motor real, 1080 x 1920, tres procesos a la vez: vuelo 1,65 s por fotograma, vista aérea 1,58 s, fachada de cerca 1,77 s. Para 1.620 fotogramas, unos 15 min. Cada fachada se calcula en la propia tarjeta (`ciudad.js`, `"vivo": "ciudad"`); es solo un punto de partida, no el decorado bueno.
