# Progreso

- **Fase actual:** 0, terminada y pendiente de aprobación. No empezar la fase 1 sin ella.
- **Rama:** `fase-0-analisis`. Sin subir: GitHub rechaza la escritura hasta instalar la app de Claude.

## Datos confirmados por el usuario
- ElevenLabs: plan Starter (de pago).
- Voz elegida: `yv3vt90rgveHul7WsJb3`. Falta comprobar que la cuenta puede usarla y qué acento tiene.
- Clave: solo como secreto de red del entorno o en ELEVENLABS_API_KEY. Nunca en archivos ni en el chat.

## Para continuar en otra sesión
1. Leer `PLAN.md`, sobre todo las decisiones (apartado 4).
2. Comprobar acceso a api.elevenlabs.io y a la clave, sin mostrarla nunca.
3. Los archivos de `pruebas/fase0/` son el código de las mediciones, con rutas del entorno original. No son el motor.

## Aprendido
- La luz horneada se guarda en HDR con la curva sRGB aplicada: hay que pasarla a lineal al leerla o sale lavada.
- Rhubarb: compilar con Boost, CMake 3.30 o superior y `-DCMAKE_POLICY_VERSION_MINIMUM=3.5`; los modelos van en `res/sphinx` junto al programa.
- Chrome sin gráfica: `--use-angle=swiftshader --enable-unsafe-swiftshader`.
