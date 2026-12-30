# Progreso

- **Fase 0:** aprobada el 30-12-2026.
- **Fase 1:** terminada con voz real el 30-12-2026. **Pendiente de que el usuario la apruebe.**
- **Rama:** `fase-1-cadena-minima`.

## Siguiente paso
Esperar la aprobación del vídeo de `prueba-minima` (sobre todo de la voz, que solo el usuario puede juzgar). Después, fase 2.

## Resultado de la fase 1
- `npm test`: 7 de 7. Control de calidad del vídeo: todo bien (5 s, 1080 x 1920, -14,5 LUFS, pico -1,6 dBTP).
- Subtítulos: el segundo aparece 0,02 s antes de que empiece a sonar su frase, medido con los silencios del audio.
- Repetición: con los fotogramas dibujados otra vez desde cero y la misma voz guardada, el MP4 sale idéntico byte a byte. Los trozos `.mkv` temporales sí difieren, solo en identificadores internos.
- Gasto: 40 caracteres. El render tarda unos 2 min 40 s.
- Defecto visible: el subtítulo toca la pieza metálica de arriba de la puerta. Corregir en la fase 2, junto con el grano.

## Datos confirmados por el usuario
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
