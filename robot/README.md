# Robot de Michi Piloto

Notion «Michi Piloto · Publicaciones» → este robot (Coolify, cada 10 min) → Postiz.

- Ficha en **Listo para producir** con el guion JSON en un bloque de código → el robot baja las capturas de la App Store (`appstore:N`, `icono`), las imágenes (`url:`) y las webs (`web:`), graba la voz con ElevenLabs, elige la siguiente pista de música, monta el vídeo con Remotion y:
  - **Short** → lo programa en YouTube, Instagram y TikTok a la hora de **Fecha** → estado **Programado**.
  - **Largo YouTube** → estado **Revisar** con el vídeo en **Vídeo**. Al pasarlo a **Aprobado**, se programa.
- Si algo falla → estado **Error** con el motivo en **Error**. Se corrige y se vuelve a poner en **Listo para producir**.

Variables: `NOTION_TOKEN`, `NOTION_DB`, `POSTIZ_URL`, `POSTIZ_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` (54aM2BR0CyyGCEDWHfxU). Volumen persistente en `/app/data` (música y rotación).
