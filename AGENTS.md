# Instrucciones para la IA

Lee `PROGRESO.md` y `PLAN.md` antes de tocar nada. El usuario es principiante, vive en España y no ejecuta nada en su ordenador: háblale claro y entrega los vídeos para descargar.

- Prepara la sesión con `npm ci` y `node estudio.mjs comprobar`. Pruebas: `npm test`. Vídeo: `node estudio.mjs crear <proyecto>`.
- El guion se escribe en `proyectos/<nombre>/guion.json` y de ahí sale `proyecto.json` solo (no lo edites a mano si hay `guion.json`). Pasos y ejemplos en `GUIA.md`. No escribas código para un vídeo concreto.
- Voz: siempre Ricky con `eleven_v4` e interpretación, por decisión del usuario (`config/config.json`). No la cambies sin que lo pida. Excepciones aprobadas: Amparo usa a Tete (`RTuKyXJgRGAQSx8Qz8Mf`), Leo a Diego (`QsTDFJEiyr4lxTvPVk8E`) y Nora usa la voz Marina (`GB7fZx4ubHWxbBE05abF`), con el mismo modelo e interpretación. Ninguna frase plana: cada una lleva en `texto` etiquetas en inglés entre corchetes con emoción, intención y ritmo según lo que pasa en la escena (`[low voice, serious warning] No abras.`). No salen en los subtítulos, pero cuentan como caracteres.
- `eleven_v4` puede repetir o añadir palabras: el motor transcribe cada toma y descarta las que no dicen el guion.
- `--sin-voz` es solo para borradores. Nunca lo entregues como vídeo terminado.
- Clave de ElevenLabs: secreto de red del entorno (encabezado `xi-api-key`) o `ELEVENLABS_API_KEY`. No la pidas, muestres, escribas ni uses si aparece en el chat.
- Pide permiso antes de superar 3000 caracteres, gastar en otro servicio, publicar o borrar.
- `referencia_*.mp4` es solo para análisis: no copiar personajes, guiones, marca ni imágenes.
- Estilo aprobado por el usuario para todos los vídeos: calidad, cámara, planos, colores, profundidad y texturas de `proyectos/la-escalera-cine`, con las reglas de cine del final de `PLAN.md`. El decorado debe cambiar de un vídeo a otro; el nivel, no.
- Mira fotogramas de cada plano antes de entregar. No digas que has oído algo.
- Termina cada fase con pruebas, resultado y fallos, y espera aprobación. Actualiza `PROGRESO.md` y `LICENCIAS.md`.
