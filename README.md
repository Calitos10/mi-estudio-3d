# mi-estudio-3d

Convierte un guion en un vídeo de animación 3D. Está en construcción: ahora mismo funcionan la cadena completa con voz real (fase 1) y la calidad de imagen de la fase 2, pendiente de aprobar. El avance está en `PROGRESO.md` y el plan en `PLAN.md`.

## Cómo se usa
No tienes que instalar nada. Abre una sesión en [claude.ai/code](https://claude.ai/code) con este repositorio y pide lo que quieras. Para seguir construyendo: «Lee PROGRESO.md y continúa».

## Dónde va la clave de ElevenLabs
En claude.ai/code, edita tu entorno y abre **Network secrets → Add secret**:

| Campo | Valor |
|---|---|
| Allowed websites | `api.elevenlabs.io` |
| Header name | `xi-api-key` |
| Prefix | vacío |
| Value | tu clave |

Así la clave no pasa por el chat ni por el repositorio, y ese dominio queda permitido. El secreto solo funciona en sesiones de ese entorno.

## Órdenes (las ejecuta Claude)
- `node estudio.mjs crear prueba-minima`: vídeo completo, con voz.
- `node estudio.mjs crear prueba-minima --sin-voz`: borrador para revisar la imagen.
- `node estudio.mjs mirar la-llamada`: unos fotogramas de cada plano para revisar la imagen.
- `npm test`: pruebas.

Lo que no cambia se reutiliza: si cambias un plano, solo se vuelve a dibujar ese plano.
