// Resuelve las imágenes del guion y las guarda en public/<id>/:
//   "appstore:N"  → captura N (desde 0) de la ficha de la App Store (guion.appStoreId)
//   "icono"       → icono de la app
//   "url:https…"  → descarga directa (Adapty, Unsplash, etc.)
//   "web:https…"  → captura de esa web (1280x760), para enseñar la fuente de un dato
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

const CLAVES = new Set(["icono", "captura", "img", "src"]);

async function bajar(url) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh) michi-robot" } });
  if (!r.ok) throw new Error(`No se pudo descargar ${url} (${r.status})`);
  return Buffer.from(await r.arrayBuffer());
}

async function fichaAppStore(id) {
  for (const pais of ["es", "us", "mx"]) {
    const j = await (await fetch(`https://itunes.apple.com/lookup?id=${id}&country=${pais}`)).json();
    const a = j.results?.[0];
    if (a && a.screenshotUrls?.length) return a;
  }
  throw new Error(`La App Store no devuelve capturas para la app ${id}`);
}

export async function resolverImagenes(guion, carpeta, id) {
  mkdirSync(carpeta, { recursive: true });
  let ficha = null;
  let n = 0;
  let navegador = null;
  const cache = new Map();

  const resolver = async (valor) => {
    if (typeof valor !== "string") return valor;
    if (!/^(appstore:|icono$|url:|web:)/.test(valor)) return valor;
    if (cache.has(valor)) return cache.get(valor);
    const nombre = `a-${n++}`;
    let buf;
    let ext = "jpg";
    if (valor === "icono" || valor.startsWith("appstore:")) {
      if (!guion.appStoreId) throw new Error("Falta appStoreId en el guion");
      ficha ||= await fichaAppStore(guion.appStoreId);
      if (valor === "icono") {
        buf = await bajar(ficha.artworkUrl512.replace(/\/[0-9]+x[0-9]+bb\.(jpg|png)$/, "/512x512bb.png"));
        ext = "png";
      } else {
        const i = Number(valor.split(":")[1]) || 0;
        const u = ficha.screenshotUrls[Math.min(i, ficha.screenshotUrls.length - 1)];
        buf = await bajar(u.replace(/\/[0-9]+x[0-9]+bb\.(jpg|png)$/, "/1242x2688bb.jpg"));
      }
    } else if (valor.startsWith("url:")) {
      buf = await bajar(valor.slice(4));
      if (/\.png(\?|$)/i.test(valor)) ext = "png";
      if (/\.webp(\?|$)/i.test(valor)) ext = "webp";
    } else {
      navegador ||= await chromium.launch();
      const pagina = await navegador.newPage({ viewport: { width: 1280, height: 760 }, locale: "es-ES" });
      await pagina.goto(valor.slice(4), { waitUntil: "domcontentloaded", timeout: 45000 });
      await pagina.waitForTimeout(3000);
      buf = await pagina.screenshot({ type: "jpeg", quality: 90 });
      await pagina.close();
    }
    const ruta = `${id}/${nombre}.${ext}`;
    writeFileSync(join(carpeta, `${nombre}.${ext}`), buf);
    if (valor.startsWith("appstore:")) {
      // Las capturas antiguas (16:9) se rellenan a la proporción de un iPhone actual para que no se recorten.
      const f = join(carpeta, `${nombre}.${ext}`);
      const [w, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", f]).toString().trim().split(",").map(Number);
      if (h / w < 2.1) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", f, "-vf", `pad=${w}:${Math.round((w * 2330) / 1075 / 2) * 2}:0:(oh-ih)/2:color=white`, f + ".tmp.jpg"]), execFileSync("mv", [f + ".tmp.jpg", f]);
    }
    cache.set(valor, ruta);
    return ruta;
  };

  const recorrer = async (o) => {
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = typeof o[i] === "object" ? (await recorrer(o[i]), o[i]) : o[i]; return; }
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      if (CLAVES.has(k)) o[k] = Array.isArray(v) ? await Promise.all(v.map(resolver)) : await resolver(v);
      else if (typeof v === "object") await recorrer(v);
    }
  };
  try {
    await recorrer(guion.escenas);
  } finally {
    if (navegador) await navegador.close();
  }
  return guion;
}
