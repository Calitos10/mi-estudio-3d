# Progreso

- **Fase 0:** aprobada el 30-12-2026.
- **Fase 1:** aprobada el 30-12-2026, con la versión 1 de la voz.
- **Fase 2:** sin empezar.
- **Rama:** `fase-1-cadena-minima`.

## Siguiente paso
Fase 2 (calidad): 10 s con pasillo nocturno, puerta y mano con móvil, que aguante la comparación con la referencia 1. Incluye quitar el grano, que el subtítulo no toque la pieza metálica y automatizar la comprobación de la voz con transcripción.

Voz aprobada: `[low voice, serious warning] No abras esa puerta. [long pause] [whispering, sinister] Yo ya estoy dentro.` En `proyectos/prueba-minima/audio` siguen también las dos tomas no elegidas.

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
- La luz horneada se guarda en HDR con la curva sRGB aplicada: hay que pasarla a lineal al leerla o sale lavada.
- Rhubarb: compilar con Boost, CMake 3.30 o superior y `-DCMAKE_POLICY_VERSION_MINIMUM=3.5`; los modelos van en `res/sphinx` junto al programa.
- Chrome sin gráfica: `--use-angle=swiftshader --enable-unsafe-swiftshader`.
