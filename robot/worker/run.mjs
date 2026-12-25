// Una pasada del robot: produce y programa las fichas pendientes de Notion.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { actualizar, fichasPendientes, guionDe } from "./notion.mjs";
import { resolverImagenes } from "./assets.mjs";
import { grabarVoces } from "./voz.mjs";
import { pistaPara, prepararMusica } from "./musica.mjs";
import { montar } from "./render.mjs";
import { programar, subir } from "./postiz.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const publico = join(raiz, "public");
mkdirSync(join(raiz, "out"), { recursive: true });

const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

async function producir(f) {
  const largo = f.formato === "Largo YouTube";
  const id = `r-${slug(f.titulo)}`;
  const carpeta = join(publico, id);
  console.log(`[robot] ${f.titulo}: preparando`);
  const guion = await guionDe(f.id);
  await resolverImagenes(guion, carpeta, id);
  guion.musica = await pistaPara(f.musica || guion.musica);
  await grabarVoces(guion, publico, id, { largo });
  writeFileSync(join(carpeta, "vuelo.json"), JSON.stringify(guion, null, 2));
  const video = await montar({ raiz, id, largo });
  const media = await subir(video, `${id}.mp4`);
  const enlace = `${media.path}#${media.id}`;
  if (largo) {
    await actualizar(f.id, { estado: "Revisar", video: enlace, musica: guion.musica, error: "" });
    console.log(`[robot] ${f.titulo}: listo para revisar`);
  } else {
    await programar({ media, fecha: f.fecha, ficha: f, largo });
    await actualizar(f.id, { estado: "Programado", video: enlace, musica: guion.musica, error: "" });
    console.log(`[robot] ${f.titulo}: programado para ${f.fecha}`);
  }
}

async function publicarAprobado(f) {
  const [path, id] = (f.video || "").split("#");
  if (!path) throw new Error("La ficha aprobada no tiene vídeo");
  await programar({ media: { id, path }, fecha: f.fecha, ficha: f, largo: f.formato === "Largo YouTube" });
  await actualizar(f.id, { estado: "Programado", error: "" });
  console.log(`[robot] ${f.titulo}: aprobado y programado`);
}

export async function runOnce() {
  prepararMusica(publico);
  const fichas = await fichasPendientes();
  // Solo produce lo que sale en las próximas 36 horas (o ya), una ficha por pasada para no saturar el servidor.
  const limite = Date.now() + 36 * 3600 * 1000;
  for (const f of fichas) {
    try {
      if (f.estado === "Aprobado") { await publicarAprobado(f); continue; }
      if (f.fecha && new Date(f.fecha).getTime() > limite && f.formato !== "Largo YouTube") continue;
      await producir(f);
      return;
    } catch (e) {
      console.error(`[robot] ${f.titulo}:`, e.message);
      await actualizar(f.id, { estado: "Error", error: e.message }).catch(() => {});
    }
  }
}
