// Monta el vídeo con Remotion y ajusta el sonido (voz siempre por encima de la música).
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { chromium } from "playwright";

let servido = null;

export async function montar({ raiz, id, largo }) {
  servido = await bundle({ entryPoint: join(raiz, "src", "index.ts"), publicDir: join(raiz, "public") });
  const inputProps = { id };
  const browserExecutable = process.env.CHROME_PATH || chromium.executablePath();
  const composition = await selectComposition({ serveUrl: servido, id: largo ? "VueloLargo" : "Vuelo", inputProps, browserExecutable });
  const bruto = join(raiz, "out", `${id}-bruto.mp4`);
  const final = join(raiz, "out", `${id}.mp4`);
  let ultimo = -1;
  await renderMedia({
    composition, serveUrl: servido, codec: "h264", crf: 20, outputLocation: bruto, inputProps, browserExecutable,
    concurrency: Number(process.env.RENDER_CONCURRENCY || 2), chromiumOptions: { gl: "swiftshader" },
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== ultimo) { ultimo = p; console.log(`[render] ${id} ${p * 10}%`); } },
  });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", bruto, "-c:v", "copy", "-af", "acompressor=threshold=-22dB:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
  return final;
}

/** Se usa cuando se cambia el código o los archivos de public (nuevo bundle). */
export function olvidarBundle() { servido = null; }
