# el-armario

Encargo: terror psicológico en segunda persona, vertical 1080 x 1920, unos 116 s, español de España, un narrador. Sin cuentas, logos ni marcas de agua. Calidad mínima: `ventana-404`. Recreación de un vídeo anterior del usuario: mismos planos, orden, acciones y texto, con nuestro sistema 3D. Rama `claude/el-armario`, sacada de `claude/happy-franklin-7pi6on`. No tocar ni mezclar `el-puente`, `el-submarino`, `main` ni otras ramas.

Estado: **paso 1 aprobado con cuatro cambios** («dos horas», «Hoy · 2:55», unos 128 s, hasta 4.500 caracteres de voz con Ricky para todo). Paso 2 en marcha. El vídeo de referencia no venía adjunto.

Idea: encuentras en tu móvil un vídeo de cuatro horas en el que sales durmiendo. Alguien sale de tu armario, te hace preguntas y vuelve a entrar. Y ahora mismo sigue ahí.

## Planos (texto exacto, tiempos e interpretación en `voz.json`)
1. Gancho, 0-5,7 s. Galería a toda velocidad: playa, perro, café, montañas. Frena en una miniatura oscura, 4:03:51. La cámara se acerca y se abre a pantalla completa.
2. 5,7-12,4. Reproductor: «Ayer · 2:55», «Cámara delantera · 4:03:51». Play. Dormitorio azul, tú dormido en primer término; detrás, la puerta y el armario de madera con franjas naranjas de la persiana. x64 hasta 0:47:00 y una sombra cubre el armario.
3. 12,4-16,4. Fuera del vídeo: mesilla con lámpara apagada, vaso de agua y móvil boca abajo, enchufado. La cámara se acerca.
4. 16,4-22,4. Vídeo desde 0:00:00 a x64. El durmiente cambia de postura a saltos. La cámara sube a la puerta, cerrada.
5. 22,4-28,4. 0:47:00, normal. Puerta quieta. La cámara gira despacio y la hoja del armario se abre sola. Dentro, negro.
6. 28,4-32,9. Sale una mano de dedos largos, luego una capucha, el cuerpo plegado. Se desdobla hasta quedar de pie: altísimo.
7. 32,9-38,1. Rebobina a x64 hasta 0:00:01. La cámara entra en la rendija del armario cerrado. Se abre un ojo que mira a cámara.
8. 38,1-42,1. 0:47:16. Intruso de frente, de abajo arriba: sudadera gris, cordones blancos, capucha. Dentro, negro total.
9. 42,1-47,6. Rodea la cama hacia nosotros, pasos lentos y seguros.
10. 47,6-53,7. Se sienta junto al durmiente. El colchón cede y la cabeza se inclina un poco. Inmóvil, mirándolo.
11. 53,7-57,4. x64 hasta 1:52:00. Luces de un coche barren la pared, el durmiente cambia de postura, él no se mueve.
12. 57,4-61,2. Se dobla muy despacio hasta pegar la capucha a la oreja.
13. 61,2-67,1. Volumen al máximo y onda. Primer plano de la cara dormida. En «contestas» se mueve la boca, ojos cerrados.
14. 67,1-76,6. Cortes secos entre la cara y lo que cuenta: cajón de la entrada con llaves (69), puerta de casa con un par de zapatillas (72), alarma 07:00 de lunes a viernes que se activa en «siete» (74,2).
15. 76,6-84. 2:09:00. Se levanta y viene al móvil hasta llenar el plano con la capucha. Solo sale la mitad de abajo de la cara, gris. Sonrisa de dientes separados.
16. 84-87,9. Índice ante la sonrisa. Retrocede, se pliega, entra en el armario y la hoja se cierra.
17. 87,9-91,4. x64 hasta el final. El naranja pasa a azul de amanecer. El armario, cerrado.
18. 91,4-96. Negro: «Fin de la grabación», «6:58». Ese negro es la pantalla del móvil, en tus manos, sentado en la misma cama. 06:59 a 07:00 y salta la alarma.
19. 96-105,2. Primera persona. Bajas el móvil: armario cerrado a los pies de la cama. Avance muy lento. Tras el susurro, la hoja se abre unos centímetros.
20. 105,2-116. Rendija con un ojo que brilla. Se oscurece y entran dos tarjetas: A «TE HACES EL DORMIDO Y NO TE MUEVES» (107), con tu cara fingiendo dormir; B «SALES CORRIENDO HACIA LA PUERTA» (110), con la puerta junto al armario. La rendija se ensancha hasta el final.

## Diseño
- Un solo dormitorio: cama, mesilla, puerta a la izquierda, armario de madera de dos hojas a los pies (2 m) y persiana. Nada cambia de sitio.
- Protagonista: joven, pelo castaño, manta azul, diseño propio. Intruso: demasiado alto y delgado, brazos largos, dedos huesudos, sudadera gris, pantalón oscuro; se pliega y desdobla de forma creíble. Nunca se ven su cara ni sus ojos fuera del armario; solo la boca en 15 y 16.
- Reproductor por código: pausa, tiempo, barra, x64 adelante y atrás, volumen y onda. Tiempos sacados de los datos. Interfaz genérica. Sin sangre, armas ni violencia.
- Luz: noche azul con franjas naranjas en el vídeo; amanecer azul frío en el presente. El intruso se recorta bien.
- Cámara: en el vídeo, desde la mesilla con acercamientos lentos; en el presente, primera persona con respiración leve. Cortes secos solo en 3, 4 y 14. Sin sustos de golpe.
- Subtítulos arriba, palabra a palabra, grandes, sin tapar capucha, boca ni tarjetas. Destacados: en `voz.json`.
- Sonido: casi sin música, fondo grave que crece; respiración, bisagra, madera, muelles, coche lejano, zumbido al pasar a x64. Preguntas susurradas y muy cerca; respuestas adormiladas. Silencio total antes de «¿Ya te has despertado?».

## Entrega
Vídeo, SRT, portada (intruso sentado en la cama, reproductor en 0:47:28), texto de publicación, 3 a 5 hashtags y comentario para fijar («¿A o B?»). Al terminar, dormitorio, intruso y reproductor a la biblioteca.

## Pasos
1) guion, caracteres y piezas; 2) dormitorio, intruso y un fotograma por plano; 3) grabar, dibujar y revisar. Cada uno espera aprobación. Si algo no llega al nivel, decirlo y proponer alternativa.

## Reloj del vídeo
2: 0:00:00 a 0:47:00 · 4: 0:00:00 a x64 · 5: 0:47:00 · 6: 0:47:06 · 7: hasta 0:00:01 · 8: 0:47:16 · 9: 0:47:20 · 10: 0:47:26 · 11: hasta 1:52:00 · 12-14: 1:52:00 en adelante · 15: 2:09:00 · 16: 2:09:08 · 17: hasta 4:03:51.

## Cambios aprobados por el usuario (mandan sobre lo de arriba)
- Plano 17: de 2:09 a 4:03:51 quedan 1 h 54 min. «Tres horas» no cuadra; propuesta: «dos horas».
- Plano 2: el vídeo se ve a las 6:59 y se grabó a las 2:55 de esa misma madrugada. «Ayer» no cuadra; propuesta: «Hoy · 2:55».
- Duración: con las pausas entre planos, `ritmo_voz` 1,12 da unos 128 s (propuesta). Para 116 s haría falta 1,25: una voz un 25 % más rápida que la natural. Es un cálculo con el ritmo medido en `ventana-404`.
- Voz: 2.842 caracteres (1.715 de texto y el resto de interpretación). Con tomas repetidas pasará de 3.000: pedir permiso hasta 4.500.

## Prueba de tiempo (`prueba-tiempo/`)
Motor real, 1080 x 1920, tres procesos a la vez, en `cocina-noche`: cuarto vacío 2,0 s por fotograma, cara de cerca 3,0 s, dos personajes enteros 3,7 s. Para unos 3.800 fotogramas, entre 60 y 90 min. Visto de paso: con la emoción `dormido` los ojos no se cierran del todo.
