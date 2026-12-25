// Voz del Michi con ElevenLabs (con tiempos por palabra para los subtítulos).
import { writeFileSync } from "node:fs";
import { join } from "node:path";

function palabrasDesde(al, texto) {
  const out = [];
  let act = null;
  for (let i = 0; i < al.characters.length; i++) {
    if (/\s/.test(al.characters[i])) { if (act) out.push(act), (act = null); continue; }
    if (!act) act = { start: al.character_start_times_seconds[i], end: al.character_end_times_seconds[i] };
    else act.end = al.character_end_times_seconds[i];
  }
  if (act) out.push(act);
  return out.length === texto.split(" ").length ? out : undefined;
}

export async function grabarVoces(guion, publico, id, { largo = false } = {}) {
  const vozId = process.env.ELEVENLABS_VOICE_ID || "54aM2BR0CyyGCEDWHfxU";
  for (let i = 0; i < guion.escenas.length; i++) {
    const e = guion.escenas[i];
    const texto = e.texto.replace(/\*/g, "");
    let j;
    for (let intento = 0; intento < 3; intento++) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${vozId}/with-timestamps`, {
        method: "POST",
        headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ text: texto, model_id: process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2", voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0.08, use_speaker_boost: true, speed: 1.02 } }),
      });
      if (r.ok) { j = await r.json(); break; }
      const msg = await r.text();
      if (intento === 2 || r.status < 500) throw new Error(`ElevenLabs ${r.status}: ${msg.slice(0, 200)}`);
      await new Promise((ok) => setTimeout(ok, 4000));
    }
    const archivo = `${id}/voz-${i}.mp3`;
    writeFileSync(join(publico, archivo), Buffer.from(j.audio_base64, "base64"));
    const p = palabrasDesde(j.alignment, e.texto);
    const finVoz = j.alignment.character_end_times_seconds.at(-1);
    e.voz = archivo;
    if (p) e.palabras = p.map((w) => ({ start: w.start + 0.15, end: w.end + 0.15 }));
    const minimo = largo ? (e.tipo === "capitulo" ? 3.2 : 2) : e.tipo === "dato" ? 2.2 : 1.3;
    e.segundos = Math.max(finVoz + (largo ? 0.7 : 0.35), minimo);
  }
  return guion;
}
