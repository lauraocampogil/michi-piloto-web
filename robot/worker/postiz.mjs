// Postiz: sube el vídeo y lo programa en YouTube, Instagram y TikTok.
import { readFileSync } from "node:fs";

const URL_ = () => (process.env.POSTIZ_URL || "https://postiz.unixcreativestudio.com").replace(/\/$/, "");
const KEY = () => process.env.POSTIZ_API_KEY;

export async function subir(ruta, nombre) {
  const fd = new FormData();
  fd.append("file", new Blob([readFileSync(ruta)], { type: "video/mp4" }), nombre);
  const r = await fetch(`${URL_()}/api/public/v1/upload`, { method: "POST", headers: { Authorization: KEY() }, body: fd });
  const j = await r.json();
  if (!r.ok || !j.path) throw new Error(`Postiz no aceptó el vídeo: ${JSON.stringify(j).slice(0, 200)}`);
  return { id: j.id, path: j.path };
}

const CANAL = {
  youtube: () => process.env.POSTIZ_YOUTUBE || "cmy0l0c0s0052nn7qg6niff68",
  instagram: () => process.env.POSTIZ_INSTAGRAM || "cmy0mc6ww0054nn7qvvseynai",
  tiktok: () => process.env.POSTIZ_TIKTOK || "cmy0jpj8z0050nn7q8nwb1uzt",
};

export async function programar({ media, fecha, ficha, largo }) {
  const m = [media];
  const tags = (ficha.hashtags || "").split(/\s+/).filter(Boolean).map((t) => t.replace(/^#/, "")).slice(0, 8).map((t) => ({ value: t, label: t }));
  const conTags = (txt) => (ficha.hashtags && !txt.includes("#") ? `${txt}\n\n${ficha.hashtags}` : txt);
  const posts = [
    { integration: { id: CANAL.youtube() }, value: [{ content: ficha.descYT || ficha.instagram, image: m }], settings: { __type: "youtube", title: (ficha.tituloYT || ficha.titulo).slice(0, 100), type: "public", selfDeclaredMadeForKids: "no", tags } },
  ];
  if (!largo) {
    posts.push({ integration: { id: CANAL.instagram() }, value: [{ content: conTags(ficha.instagram), image: m }], settings: { __type: "instagram", post_type: "post", collaborators: [] } });
    posts.push({ integration: { id: CANAL.tiktok() }, value: [{ content: conTags(ficha.tiktok || ficha.instagram), image: m }], settings: { __type: "tiktok", privacy_level: process.env.TIKTOK_PRIVACY || "SELF_ONLY", duet: false, stitch: false, comment: true, autoAddMusic: "no", brand_content_toggle: false, brand_organic_toggle: false, content_posting_method: process.env.TIKTOK_MODE || "UPLOAD" } });
  }
  const cuando = new Date(fecha);
  const ahora = Date.now();
  const body = { type: cuando.getTime() < ahora + 5 * 60 * 1000 ? "now" : "schedule", date: (cuando.getTime() < ahora ? new Date(ahora + 60000) : cuando).toISOString(), shortLink: false, tags: [], posts };
  const r = await fetch(`${URL_()}/api/public/v1/posts`, { method: "POST", headers: { Authorization: KEY(), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`Postiz no programó la publicación (${r.status}): ${t.slice(0, 200)}`);
  return JSON.parse(t);
}
