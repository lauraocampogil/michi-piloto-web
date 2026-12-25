import { PALABRAS_POR_SEGUNDO } from "./estilo";
import type { Guion, Tiempos } from "./types";

/** Tiempos estimados (sin voz), para previsualizar el vídeo antes de generar el audio. */
export const estimarTiempos = (guion: Guion): Tiempos => {
  const palabras: Tiempos["palabras"] = [];
  const escenas: Tiempos["escenas"] = [];
  let t = 0.3;
  for (const escena of guion.escenas) {
    const start = t;
    for (const w of escena.texto.split(/\s+/).filter(Boolean)) {
      const dur = 1 / PALABRAS_POR_SEGUNDO;
      palabras.push({ w, start: t, end: t + dur });
      t += dur;
    }
    t += 0.35;
    escenas.push({ start, end: t });
  }
  return { duracion: t + 0.8, palabras, escenas, conVoz: false };
};
