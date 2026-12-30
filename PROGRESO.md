# Progreso

- **Fase 0:** aprobada el 30-12-2026.
- **Fase 1:** construida, **sin terminar**. Falta generar la voz real.
- **Rama:** `fase-1-cadena-minima`.

## Siguiente paso
1. En una sesión de claude.ai/code cuyo entorno tenga el secreto de ElevenLabs: `npm ci`, `npm test` y `node estudio.mjs crear prueba-minima`.
2. Comprobar que la cuenta puede usar la voz, que los subtítulos coinciden con el audio y que dos ejecuciones dan el mismo archivo.
3. Enseñar el vídeo al usuario y esperar su aprobación antes de la fase 2.

## Datos confirmados por el usuario
- ElevenLabs: plan Starter (de pago).
- Voz elegida: `yv3vt90rgveHul7WsJb3`. Falta comprobar que la cuenta puede usarla y qué acento tiene.
- Clave: solo como secreto de red del entorno o en ELEVENLABS_API_KEY. Nunca en archivos ni en el chat.

## Para continuar en otra sesión
1. Leer `PLAN.md`, sobre todo las decisiones (apartado 4).
2. Los archivos de `pruebas/fase0/` son el código de las mediciones, con rutas del entorno original. No son el motor.

## Aprendido
- La luz horneada se guarda en HDR con la curva sRGB aplicada: hay que pasarla a lineal al leerla o sale lavada.
- Rhubarb: compilar con Boost, CMake 3.30 o superior y `-DCMAKE_POLICY_VERSION_MINIMUM=3.5`; los modelos van en `res/sphinx` junto al programa.
- Chrome sin gráfica: `--use-angle=swiftshader --enable-unsafe-swiftshader`.
