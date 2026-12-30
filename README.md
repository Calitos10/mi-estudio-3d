# mi-estudio-3d

Convierte una idea en un vídeo vertical de animación 3D, con voces, música y subtítulos.

## Pedir un vídeo
No tienes que instalar nada.
1. Abre una sesión en [claude.ai/code](https://claude.ai/code) con este repositorio.
2. Escribe tu idea: «Haz una comedia de 30 segundos en una peluquería». Puedes decir duración, tono, personajes y cómo acaba.
3. La IA te enseña el guion. Cámbialo o apruébalo: hasta entonces no se gasta voz.
4. Recibes el vídeo en el chat para descargarlo. **Guárdalo:** los vídeos no se quedan en el repositorio.

Categorías: comedia, terror, misterio, romance, aventura, drama, anuncio y explicación.

Tiempos aproximados: entre 20 y 35 minutos de dibujo para un vídeo de 36 segundos, y más si hace falta un decorado nuevo. Un vídeo así gasta entre 400 y 800 caracteres de ElevenLabs.

## Clave de ElevenLabs
En claude.ai/code, edita tu entorno y abre **Network secrets → Add secret**:

| Campo | Valor |
|---|---|
| Allowed websites | `api.elevenlabs.io` |
| Header name | `xi-api-key` |
| Prefix | vacío |
| Value | tu clave |

Así la clave no pasa por el chat ni por el repositorio. Solo funciona en sesiones de ese entorno.

## Si algo falla
Pídele a la IA: «Ejecuta comprobar». Repasa programa, navegador, biblioteca, espacio y conexión con ElevenLabs, sin gastar caracteres. Si se corta a medias, «continúa»: lo grabado y dibujado se aprovecha mientras la sesión siga viva.

## Para la IA
Pasos en `GUIA.md`, avance en `PROGRESO.md`, plan en `PLAN.md`. Órdenes: `comprobar`, `planificar`, `voces`, `revisar`, `mirar` y `crear` (`node estudio.mjs <orden> <proyecto>`).
