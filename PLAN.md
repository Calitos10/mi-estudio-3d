# Plan del estudio 3D (fase 0)

Estado: **aprobado** el 30-12-2026. Mediciones hechas el 30-12-2026.

## 1. Qué enseñan las referencias

Se midieron cortes, volumen y brillo, y se revisaron unos 25 fotogramas de cada vídeo. El audio se midió, no se escuchó.

| | referencia_1 | referencia_2 |
|---|---|---|
| Duración | 85 s | 110 s |
| Montaje | Planos largos y cámara en movimiento; solo 2 cortes bruscos detectados | 28 cortes bruscos detectados, uno cada 4 s aproximadamente |
| Punto de vista | Primera persona: manos, móvil, puerta | Tercera persona, primeros planos y detalles |
| Luz | Naranja cálido contra azul nocturno; la luz bajo la puerta cuenta la historia | Muy oscura, con dos lámparas de color y sombras en la cara |
| Subtítulos | Letra estrecha, arriba, un color por personaje | Mayúsculas, última palabra en amarillo, posición variable |
| Final | Pregunta y opciones A y B que aparecen una a una | Termina en una pregunta hablada, sin pantalla A/B |
| Volumen | -13,7 LUFS, pico +0,2 dBTP | -14,0 LUFS, pico +0,2 dBTP |

Las dos son de 720 x 1280. Nosotros haremos 1080 x 1920, a -14 LUFS y con pico máximo de -1 dBTP para que no sature.

La referencia 1 gana en luz y materiales. La 2 tiene personajes completos, pero toscos: barba en tiras y dientes que se salen. Ese es el riesgo real de los personajes hechos por código.

## 2. Entorno

2 núcleos ARM, 7 GB de memoria, 60 GB libres, sin tarjeta gráfica. Cada orden dura como máximo 10 minutos y los procesos en segundo plano se detienen poco después de cada respuesta. Por eso el render irá por trozos, guardará lo hecho y podrá continuar.

| Herramienta | Resultado |
|---|---|
| Blender 5.3.1 (módulo de Python) | Funciona; viene preparado en este entorno. En otro puede haber que instalarlo de otra forma |
| Three.js 0.188.0 en Chrome sin gráfica | Funciona |
| FFmpeg 6.1.1 | Funciona |
| Rhubarb Lip Sync | Compilado aquí y probado: 6 s de audio en 0,6 s. Necesita Boost y un CMake más nuevo que el del sistema |
| Reconocimiento de voz | huggingface.co está bloqueado. Las descargas de GitHub responden; falta probar un modelo |
| api.elevenlabs.io | Bloqueado, y no hay clave configurada |
| Subir cambios a GitHub | Rechazado hasta instalar la app de Claude en GitHub |

## 3. Prueba de motores

Misma escena sencilla (pasillo, puerta, móvil) a 1080 x 1920. Imagen: `pruebas/fase0/comparativa_motores.png`.

| Método | Por fotograma | 60 s de vídeo (1800 fotogramas) |
|---|---|---|
| Blender Cycles, 64 muestras | 275 s | unos 137 h |
| Blender Cycles, 16 muestras | 98 s | unas 49 h |
| Blender EEVEE | 57 s | unas 28 h |
| Three.js con luz directa | 1,3 s | unos 39 min |
| **Combinado: luz calculada en Blender + Three.js** | **0,9 s** | **unos 26 min** |

El combinado necesita además unos 4 minutos por escenario, una sola vez. Dos ejecuciones dieron una imagen idéntica byte a byte. La prueba no incluye personajes ni efectos: con ellos calculo entre 30 y 90 minutos de render por minuto de vídeo. Es una estimación, no una medida.

Defecto visible: grano en paredes y suelo. Se corregirá con más muestras y limpieza de ruido en la fase 2.

## 4. Decisiones

1. **Blender fabrica, Three.js filma.** Blender crea piezas, personajes y la luz fija de cada escenario. Three.js mueve cámara, personajes y luces móviles.
2. **Sin Remotion ni React** (cambio respecto a la propuesta). Su ventaja principal es el editor visual, que habría que abrir en un ordenador. Aquí un programa propio dibuja los fotogramas y FFmpeg los une: menos piezas y repetir un solo plano es directo. Remotion es gratis para particulares y empresas de hasta 3 personas, así que se puede recuperar. No se ha medido su velocidad.
3. **Boca:** Rhubarb con el reconocedor fonético, contrastado con los tiempos por letra de ElevenLabs. El español se pronuncia casi como se escribe, así que esos tiempos ayudan mucho.
4. **Voces en el repositorio.** ElevenLabs no garantiza repetir la misma toma aunque se use la misma semilla. Para que un proyecto dé siempre el mismo resultado se conserva el audio aprobado.
5. **Modelo de voz:** se comparará `eleven_v4` con `eleven_multilingual_v2`, cuya documentación nombra el español de España. Se decidirá según el plan y las muestras.
6. **Efectos y ambiente:** generados por código. La música por código será sencilla (tensión, pulsos, notas largas); para algo mejor hará falta una pista con licencia.
7. **Vídeos fuera del repositorio.** Se entregan para descargar. GitHub rechaza archivos de más de 100 MB.

## 5. Qué es realista

**Sí:** estilo de la referencia 1 (escenarios, puertas, móvil, luz, subtítulos, final A/B); varios formatos; repetir un solo plano; voz en español; personajes estilizados que hablan, miran y gesticulan.

**Con límites:**
- Personajes: buenos en plano medio y con diseño sencillo. Primeros planos largos y emociones sutiles necesitarán varias rondas.
- Manos: poses preparadas (sujetar, señalar, girar el pomo), no cualquier gesto.
- Caminar y sentarse: correcto, no a nivel de captura de movimiento.
- "Un prompt basta": Claude escribe el guion en la sesión y el programa hace el resto. El programa solo, sin Claude, necesitaría otro servicio de IA de pago.
- "Cualquier historia": sí con lo que haya en la biblioteca. Un objeto nuevo se fabrica primero y alarga ese vídeo.

**No:** realismo fotográfico, telas o pelo con física real, multitudes, peleas complejas, ni vídeos en pocos minutos con esta máquina.

**Lo que Claude no puede hacer:** escuchar. Puede medir volumen, silencios y sincronía, y transcribir para comprobar el texto. Si una voz suena natural lo decide el usuario.

## 6. Cuánto ocupará (estimación)

| | Tamaño |
|---|---|
| Repositorio hoy | 36 MB, casi todo las referencias |
| Repositorio terminado | 150-400 MB, según la biblioteca |
| Cada vídeo de 60 s | 60-90 MB |
| Archivos temporales por vídeo de 60 s | unos 3 GB, se pueden borrar |

## 7. Riesgos

| Riesgo | Respuesta |
|---|---|
| Los personajes no llegan al nivel | Es la fase 3 y va antes de construir el resto. Alternativas: diseño más simple, más primera persona o una base de personaje con licencia libre |
| La sesión se corta durante un render | Render por trozos que continúa donde quedó |
| Cambia el entorno en la nube | Versiones fijadas y un programa que comprueba e instala todo |
| Falta la clave de voz | La fase 1 no se da por terminada sin voz real |
| Plan gratuito de ElevenLabs | Solo uso no comercial y citando a ElevenLabs. Se bloqueará el modo publicidad hasta confirmar un plan de pago |

## 8. Fases y cómo se aprueban

| Fase | Entrega | Se aprueba si |
|---|---|---|
| 1. Cadena mínima | Vídeo de 5 s con voz y subtítulo, con una orden | Se repite igual y los subtítulos coinciden |
| 2. Calidad | 10 s: pasillo nocturno, puerta y mano con móvil | Aguanta la comparación con la referencia 1 |
| 3. Personajes | Dos personas conversan 15 s | Se reconocen entre planos; boca y cara sin fallos |
| 4a. Lenguaje de cine | `la-escalera` rodada otra vez en un pasillo con fondo | El usuario ve profundidad, posiciones naturales y cámara con intención |
| 4b. Mundo | Historia de 45 s con tres escenarios | Continuidad de luz, posición y ropa, y las reglas de cine de abajo |
| 5. Automatización | Vídeo nuevo desde un prompt | No se edita código a mano |
| 6. Generalidad | Un anuncio y una explicación | Mismo motor, solo cambian datos y estilo |
| 7. Acabado | Guía, caché, errores y pruebas | Funciona desde una sesión limpia |

### Reglas de cine (petición del usuario al ver la fase 3)
No vale poner a los personajes juntos delante de una pared. Desde la fase 4:
- **Profundidad:** cada plano tiene algo cerca, algo en medio y un fondo lejano; desenfoque de lo que no importa y cambio de foco cuando cambia la atención.
- **Posiciones:** los personajes están a distancias creíbles, se orientan el uno al otro y se mueven por una razón. Se respeta el eje: quien mira a la derecha sigue mirando a la derecha tras el corte.
- **Variedad:** plano general que sitúa, por encima del hombro, primer plano, detalle y punto de vista. Cada corte cuenta algo nuevo.
- **Cámara:** cada movimiento tiene un motivo (acercarse al miedo, descubrir algo, seguir a alguien), con arranque y frenada suaves. También puede quedarse quieta.
- **Cuerpo:** brazos, manos y pasos, necesarios para los planos abiertos.
