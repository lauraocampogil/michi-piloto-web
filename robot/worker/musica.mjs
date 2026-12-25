// Biblioteca de música: 8 pistas distintas que rotan (nunca la misma dos vídeos seguidos).
// Las pistas se crean una vez con ElevenLabs Music y se guardan en DATA_DIR (volumen persistente).
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync, rmSync, lstatSync } from "node:fs";
import { join } from "node:path";

const comun = ", original composition, instrumental, no vocals, no intro, no fade-out, steady tempo throughout, good from the very first second, mixed to sit under a voiceover";
export const PISTAS = [
  "Tense cinematic trailer pulse, 100 BPM, ticking hi-hat, deep sub bass hits, staccato strings building suspense, dark and modern",
  "Retro synthwave, 105 BPM, warm analog arpeggios, punchy drum machine, nostalgic neon night drive, confident",
  "Lo-fi hip hop beat, 85 BPM, dusty vinyl crackle, mellow Rhodes chords, laid-back boom bap drums, curious and cozy",
  "Minimal dark trap beat, 140 BPM half-time feel, sparse 808s, crisp hi-hat rolls, eerie bell melody, mysterious",
  "Funky upbeat groove, 110 BPM, slap bass, wah guitar, tight claps, brass hits, playful and energetic",
  "Orchestral suspense, 95 BPM, pizzicato strings sneaking, low brass swells, timpani accents, detective investigation mood",
  "Modern electronic tech pulse, 120 BPM, clean plucky synths, side-chained pads, four-on-the-floor kick, sleek startup vibe",
  "Playful quirky pizzicato and marimba, 115 BPM, light percussion, whimsical and clever, like a cartoon heist",
];

const DATA = process.env.DATA_DIR || "/app/data";

/** Deja public/musica apuntando al volumen persistente (si existe). */
export function prepararMusica(publico) {
  const dir = join(DATA, "musica");
  mkdirSync(dir, { recursive: true });
  const enPublic = join(publico, "musica");
  if (existsSync(join(enPublic, "jazz.mp3")) && !existsSync(join(dir, "jazz.mp3"))) writeFileSync(join(dir, "jazz.mp3"), readFileSync(join(enPublic, "jazz.mp3")));
  if (!lstatSync(enPublic).isSymbolicLink()) { rmSync(enPublic, { recursive: true, force: true }); symlinkSync(dir, enPublic); }
  return dir;
}

async function crearPista(n, destino) {
  const r = await fetch("https://api.elevenlabs.io/v1/music", {
    method: "POST",
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: PISTAS[n] + comun, music_length_ms: 90000, model_id: "music_v1", force_instrumental: true }),
  });
  if (!r.ok) throw new Error(`ElevenLabs Music ${r.status}: ${(await r.text()).slice(0, 200)}`);
  writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}

/** Elige la siguiente pista de la rotación (o la que pida el guion) y la crea si aún no existe. */
export async function pistaPara(pedida) {
  const dir = join(DATA, "musica");
  const estado = join(DATA, "rotacion.json");
  let ultima = -1;
  try { ultima = JSON.parse(readFileSync(estado, "utf8")).ultima; } catch {}
  let n = /^pista-0?([1-8])$/.test(pedida || "") ? Number(pedida.replace(/\D/g, "")) - 1 : (ultima + 1) % PISTAS.length;
  if (n === ultima) n = (n + 1) % PISTAS.length;
  const nombre = `pista-${String(n + 1).padStart(2, "0")}.mp3`;
  if (!existsSync(join(dir, nombre))) await crearPista(n, join(dir, nombre));
  writeFileSync(estado, JSON.stringify({ ultima: n }));
  return `musica/${nombre}`;
}
