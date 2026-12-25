import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Ejemplos visuales para el vídeo largo: cada vez que la voz dice algo, se ve un ejemplo real
 * (foto, pantalla de la app, web con la fuente, reseña real…). Cada visual empieza en una palabra
 * de la locución (`at` = índice de palabra) y dura hasta el siguiente.
 */
export type Visual = {
  at: number;
  t: "foto" | "recorte" | "movil" | "movil2" | "web" | "resena" | "cifra" | "tira" | "notifs" | "sensor" | "iaslop";
  src?: string | string[];
  txt?: string; // palabra clave grande (serif)
  sub?: string; // etiqueta pequeña (mono) o URL de la web
  foco?: [number, number, number, number]; // zona a la que hace zoom la web (fracciones x,y,w,h)
  lado?: "izq" | "der";
  ar?: number; // proporción ancho/alto de la captura web
  oscuro?: boolean;
};

const PAPEL = "#F2EBDD";
const PAPEL2 = "#FBF7EE";
const TINTA = "#1B2A4A";
const ROJO = "#FF5A1F";
const SERIF = "Fraunces, Georgia, serif";
const MONO = "'JetBrains Mono', monospace";
const suave = Easing.bezier(0.22, 1, 0.36, 1);
const ent = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
const F = (s: string) => staticFile(s.includes("/") ? s : `l01-fotos/${s}.jpg`);
const arr = (s?: string | string[]) => (s ? (Array.isArray(s) ? s : [s]) : []);

const Papel: React.FC<{ oscuro?: boolean }> = ({ oscuro }) => (
  <AbsoluteFill style={{ background: oscuro ? TINTA : PAPEL }}>
    {!oscuro && <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(27,42,74,0.12) 1.6px, transparent 1.6px)", backgroundSize: "34px 34px" }} />}
  </AbsoluteFill>
);

const Movil: React.FC<{ src: string; h: number; style?: React.CSSProperties }> = ({ src, h, style }) => (
  <div style={{ height: h, width: h * 0.462, borderRadius: h * 0.075, background: "#0B0B0C", padding: h * 0.014, boxShadow: "0 40px 90px rgba(10,15,30,0.35)", ...style }}>
    <div style={{ width: "100%", height: "100%", borderRadius: h * 0.062, overflow: "hidden", background: "#000" }}>
      <Img src={F(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%" }} />
    </div>
  </div>
);

const Etiqueta: React.FC<{ v: Visual; f: number; x: number; y: number; w: number; claro?: boolean }> = ({ v, f, x, y, w, claro }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w }}>
    {v.sub && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: ROJO, textTransform: "uppercase", opacity: ent(f, 2, 10) }}>{v.sub}</div>}
    {v.txt && (
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: v.txt.length > 18 ? 84 : 112, lineHeight: 1.0, color: claro ? PAPEL : TINTA, marginTop: 14, opacity: ent(f, 4, 12), transform: `translateY(${(1 - ent(f, 4, 14)) * 30}px)` }}>
        {v.txt.split("*").map((p, k) => <span key={k} style={{ color: k % 2 ? ROJO : undefined }}>{p}</span>)}
      </div>
    )}
  </div>
);

const UnVisual: React.FC<{ v: Visual; f: number; dur: number }> = ({ v, f, dur }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 15, stiffness: 170 } });
  const p = Math.min(1, f / Math.max(1, dur));
  const src = arr(v.src);

  if (v.t === "foto") {
    const z = 1.04 + 0.08 * p;
    return (
      <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
        <Img src={F(src[0])} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z}) translateX(${(v.lado === "izq" ? 1 : -1) * p * 18}px)` }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.45) 100%)" }} />
        {v.txt && <div style={{ position: "absolute", left: 110, top: 90, maxWidth: 1100, fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 120, lineHeight: 1, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,0.5)", opacity: ent(f, 3, 11), transform: `translateY(${(1 - ent(f, 3, 13)) * 30}px)` }}>{v.txt.split("*").map((q, k) => <span key={k} style={{ color: k % 2 ? "#FF8A6B" : undefined }}>{q}</span>)}</div>}
        {v.sub && <div style={{ position: "absolute", right: 40, top: 36, fontFamily: MONO, fontSize: 20, color: "rgba(255,255,255,0.75)", letterSpacing: 2 }}>{v.sub}</div>}
      </AbsoluteFill>
    );
  }

  if (v.t === "movil") {
    const der = v.lado !== "izq";
    const h = 900;
    return (
      <AbsoluteFill>
        <Papel oscuro={v.oscuro} />
        <Movil src={src[0]} h={h} style={{ position: "absolute", top: 70 + (1 - s) * 120 - p * 20, left: der ? 1120 : 220, transform: `rotate(${(der ? 3 : -3) * (1 - s * 0.6)}deg)` }} />
        <Etiqueta v={v} f={f} x={der ? 160 : 760} y={330} w={860} claro={v.oscuro} />
      </AbsoluteFill>
    );
  }

  if (v.t === "movil2" || v.t === "tira") {
    const n = src.length;
    const h = n >= 4 ? 640 : n === 3 ? 720 : 740;
    const w = h * 0.462;
    const gap = n >= 4 ? 40 : 70;
    const total = n * w + (n - 1) * gap;
    const x0 = (1920 - total) / 2;
    const labels = (v.txt || "").split("|");
    return (
      <AbsoluteFill>
        <Papel oscuro={v.oscuro} />
        {v.sub && <div style={{ position: "absolute", left: 0, right: 0, top: 46, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: ROJO, textTransform: "uppercase", opacity: ent(f, 0, 8) }}>{v.sub}</div>}
        {src.map((sr, k) => {
          const d = k * 5;
          const e = ent(f, d, d + 14);
          return (
            <div key={k} style={{ position: "absolute", left: x0 + k * (w + gap) - (v.t === "tira" ? p * 40 : 0), top: (n >= 4 ? 170 : 100) + (1 - e) * 140, opacity: e }}>
              <Movil src={sr} h={h} />
              {labels[k] && <div style={{ width: w, textAlign: "center", marginTop: 18, fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: n >= 3 ? 38 : 52, lineHeight: 1.05, color: v.oscuro ? PAPEL : k === n - 1 && n === 2 ? ROJO : TINTA }}>{labels[k]}</div>}
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }

  if (v.t === "web") {
    const [fx, fy, fw, fh] = v.foco || [0, 0, 1, 1];
    const W = 1400, H = Math.min(900, Math.round(1400 / (v.ar || 1.664)) + 56);
    const zoomMax = Math.min(1.9, 1 / Math.max(fw, fh * (W / H) * 0.62));
    const zp = interpolate(f, [12, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
    const z = v.foco ? 1 + (zoomMax - 1) * zp : 1 + 0.04 * p;
    const cx = (fx + fw / 2) * 100, cy = (fy + fh / 2) * 100;
    return (
      <AbsoluteFill>
        <Papel oscuro={v.oscuro} />
        <div style={{ position: "absolute", left: (1920 - W) / 2, top: 36 + (1 - s) * 80, width: W, height: H, borderRadius: 22, overflow: "hidden", background: "#fff", boxShadow: "0 40px 100px rgba(10,15,30,0.3)", opacity: s }}>
          <div style={{ height: 56, background: "#ECEAE6", display: "flex", alignItems: "center", gap: 12, padding: "0 22px" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />)}
            <div style={{ marginLeft: 20, flex: 1, height: 34, borderRadius: 10, background: "#fff", fontFamily: "Inter, sans-serif", fontSize: 20, color: "#555", display: "flex", alignItems: "center", padding: "0 18px" }}>🔒 {v.sub || ""}</div>
          </div>
          <div style={{ position: "absolute", top: 56, left: 0, right: 0, bottom: 0, overflow: "hidden", background: "#fff" }}>
            <div style={{ width: "100%", height: "100%", transform: `scale(${z})`, transformOrigin: `${cx}% ${cy}%` }}>
              <Img src={F(src[0])} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%" }} />
              {v.foco && <div style={{ position: "absolute", left: `${fx * 100}%`, top: `${fy * 100}%`, width: `${fw * 100}%`, height: `${fh * 100}%`, border: `4px solid ${ROJO}`, borderRadius: 12, opacity: ent(f, 30, 38), boxShadow: "0 0 0 9999px rgba(0,0,0,0.12)" }} />}
            </div>
          </div>
        </div>
        {v.txt && <div style={{ position: "absolute", right: 120, bottom: 150, background: ROJO, color: "#fff", fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 80, padding: "10px 34px", borderRadius: 18, transform: `rotate(-3deg) scale(${spring({ frame: f - 34, fps, config: { damping: 10, stiffness: 220 } })})` }}>{v.txt}</div>}
      </AbsoluteFill>
    );
  }

  if (v.t === "recorte") {
    // Recorte de una fuente oficial (la frase exacta), grande y con la URL debajo
    return (
      <AbsoluteFill>
        <Papel oscuro={v.oscuro} />
        {v.txt && <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 200, lineHeight: 1, color: ROJO, transform: `scale(${0.8 + 0.2 * s})` }}>{v.txt}</div>}
        <div style={{ position: "absolute", left: 210, right: 210, top: v.txt ? 430 : 300, background: "#fff", borderRadius: 22, padding: "34px 40px", boxShadow: "0 30px 80px rgba(10,15,30,0.22)", opacity: ent(f, 4, 12), transform: `translateY(${(1 - ent(f, 4, 16)) * 50}px) rotate(-0.6deg)` }}>
          <Img src={F(src[0])} style={{ width: "100%", display: "block" }} />
        </div>
        {v.sub && <div style={{ position: "absolute", left: 0, right: 0, top: v.txt ? 430 + 60 : 300 + 60, transform: "translateY(var(--h,0))" }} />}
        {v.sub && <div style={{ position: "absolute", left: 210, bottom: 150, fontFamily: MONO, fontWeight: 700, fontSize: 28, color: v.oscuro ? PAPEL : TINTA, letterSpacing: 2, opacity: ent(f, 10, 18) }}>FUENTE · {v.sub}</div>}
      </AbsoluteFill>
    );
  }

  if (v.t === "resena") {
    return (
      <AbsoluteFill>
        <Papel oscuro={v.oscuro} />
        {v.sub && <div style={{ position: "absolute", left: 0, right: 0, top: 60, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: ROJO, textTransform: "uppercase" }}>{v.sub}</div>}
        {src.map((sr, k) => {
          const d = k * 12;
          const e = ent(f, d, d + 12);
          const n = src.length;
          const pila = n <= 2;
          const w = pila ? 1380 : 860;
          const col = pila ? 0 : k % 2;
          const row = pila ? k : Math.floor(k / 2);
          const top0 = n === 1 ? 300 : pila ? 150 : 170;
          return (
            <div key={k} style={{ position: "absolute", left: pila ? (1920 - w) / 2 + (k % 2 ? 40 : -40) : 90 + col * 900, top: top0 + row * (pila ? 470 : 380) + (1 - e) * 60, width: w, opacity: e, transform: `rotate(${(k % 2 ? 1.2 : -1.2)}deg)`, borderRadius: 24, overflow: "hidden", boxShadow: "0 24px 60px rgba(10,15,30,0.2)", background: "#E6E5EA" }}>
              <Img src={F(sr)} style={{ width: "100%", display: "block" }} />
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }

  if (v.t === "cifra") {
    return (
      <AbsoluteFill>
        <Papel oscuro={v.oscuro} />
        {src[0] && <div style={{ position: "absolute", left: 160, top: 100 + (1 - s) * 80, width: 820, height: 820, borderRadius: 30, overflow: "hidden", boxShadow: "0 30px 80px rgba(10,15,30,0.25)", opacity: s }}><Img src={F(src[0])} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 20%" }} /></div>}
        <div style={{ position: "absolute", left: src[0] ? 1060 : 0, right: src[0] ? 80 : 0, top: 300, textAlign: src[0] ? "left" : "center" }}>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 230, lineHeight: 1, color: ROJO, transform: `scale(${0.75 + 0.25 * s})`, transformOrigin: "0 50%" }}>{v.txt}</div>
          {v.sub && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: v.oscuro ? PAPEL : TINTA, marginTop: 24, letterSpacing: 2, opacity: ent(f, 8, 16) }}>{v.sub}</div>}
        </div>
      </AbsoluteFill>
    );
  }

  if (v.t === "notifs") {
    // Notificaciones encadenadas en la pantalla de bloqueo (el truco de iOS)
    const n = Math.min(6, 1 + Math.floor(f / 14));
    return (
      <AbsoluteFill>
        <Papel oscuro />
        <div style={{ position: "absolute", left: 1060, top: 60, width: 440, height: 950, borderRadius: 66, background: "linear-gradient(160deg,#1d2a4a,#0b0f1c)", padding: 18, boxShadow: "0 40px 90px rgba(0,0,0,0.5)" }}>
          <div style={{ textAlign: "center", color: "#fff", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 96, marginTop: 70 }}>7:00</div>
          {Array.from({ length: n }).map((_, k) => (
            <div key={k} style={{ margin: "14px 10px 0", background: "rgba(255,255,255,0.88)", borderRadius: 22, padding: "16px 18px", fontFamily: "Inter, sans-serif", opacity: ent(f - k * 14, 0, 6), transform: `translateY(${(1 - ent(f - k * 14, 0, 8)) * -30}px)` }}>
              <div style={{ fontSize: 17, color: "#666", fontWeight: 700 }}>DESPEGUE · ahora</div>
              <div style={{ fontSize: 22, color: "#111", fontWeight: 700, marginTop: 4 }}>⏰ ¡Arriba! Misión: 30 pasos</div>
            </div>
          ))}
        </div>
        <Etiqueta v={{ ...v, txt: v.txt || "Una cada *pocos segundos*", sub: v.sub || "el truco de iOS" }} f={f} x={160} y={330} w={820} claro />
      </AbsoluteFill>
    );
  }

  if (v.t === "sensor") {
    // Señal del acelerómetro: caminar (regular) vs sacudir (caótico)
    const pts = (fn: (x: number) => number) => Array.from({ length: 120 }, (_, i) => `${i * 13},${110 - fn(i) * 80}`).join(" ");
    const caminar = pts((i) => Math.sin(i / 3.2) * 0.9);
    const sacudir = pts((i) => Math.sin(i * 2.7) * Math.sin(i * 0.9 + 1) * (0.6 + 0.4 * Math.sin(i * 7.3)));
    const rev = ent(f, 4, Math.max(20, dur * 0.6));
    return (
      <AbsoluteFill>
        <Papel />
        {[["caminar · ~2 pasos/seg · cuenta", caminar, TINTA, 150], ["sacudir en la cama · caótico · no cuenta", sacudir, ROJO, 590]].map(([lab, pp, c, y], k) => (
          <div key={k} style={{ position: "absolute", left: 180, top: y as number, width: 1560 }}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, color: c as string, letterSpacing: 3 }}>{(k ? "✗ " : "✓ ") + (lab as string)}</div>
            <svg width={1560} height={220} style={{ marginTop: 14, background: PAPEL2, borderRadius: 20 }}>
              <polyline points={pp as string} fill="none" stroke={c as string} strokeWidth={6} strokeLinejoin="round" strokeDasharray={2400} strokeDashoffset={2400 * (1 - rev)} />
            </svg>
          </div>
        ))}
      </AbsoluteFill>
    );
  }

  if (v.t === "iaslop") {
    // Primera versión "hecha por IA": degradado morado, emojis, tarjetas genéricas
    return (
      <AbsoluteFill>
        <Papel />
        <div style={{ position: "absolute", left: 260, top: 80 + (1 - s) * 100, width: 420, height: 900, borderRadius: 60, padding: 16, background: "#0B0B0C", boxShadow: "0 40px 90px rgba(10,15,30,0.35)", transform: "rotate(-3deg)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 48, overflow: "hidden", background: "linear-gradient(160deg,#7F5AF0,#C850C0 55%,#FFCC70)", padding: 28, fontFamily: "Inter, sans-serif", color: "#fff" }}>
            <div style={{ fontSize: 40, fontWeight: 700, marginTop: 40 }}>✨ Good Morning! ☀️</div>
            {["⏰ Smart Alarm 🚀", "💪 Wake Up Missions 🎯", "🌈 Sleep Insights 💤", "🔥 Streaks & Rewards 🏆"].map((t, k) => (
              <div key={k} style={{ marginTop: 22, padding: "22px 20px", borderRadius: 22, background: "rgba(255,255,255,0.22)", border: "1px solid rgba(255,255,255,0.4)", fontSize: 26, fontWeight: 700 }}>{t}</div>
            ))}
          </div>
        </div>
        <div style={{ position: "absolute", left: 250, top: 470, transform: `rotate(-14deg) scale(${spring({ frame: f - 20, fps, config: { damping: 9, stiffness: 230 } })})`, border: `12px solid ${ROJO}`, color: ROJO, background: "rgba(242,235,221,0.85)", borderRadius: 22, padding: "8px 30px", fontFamily: MONO, fontWeight: 700, fontSize: 70, letterSpacing: 6 }}>HECHO POR IA</div>
        {src[0] && <Movil src={src[0]} h={900} style={{ position: "absolute", left: 1180, top: 80 + (1 - ent(f, Math.floor(dur * 0.45), Math.floor(dur * 0.45) + 14)) * 140, opacity: ent(f, Math.floor(dur * 0.45), Math.floor(dur * 0.45) + 10), transform: "rotate(3deg)" }} />}
        <div style={{ position: "absolute", left: 800, top: 440, fontSize: 110, color: ROJO, opacity: ent(f, Math.floor(dur * 0.4), Math.floor(dur * 0.4) + 8) }}>→</div>
      </AbsoluteFill>
    );
  }
  return null;
};

export const Visuales: React.FC<{ vis: Visual[]; palabras?: { start: number }[]; frames: number }> = ({ vis, palabras, frames }) => {
  const frame = useCurrentFrame();
  const ini = vis.map((v) => (v.at <= 0 ? 0 : Math.round(((palabras && palabras[v.at] ? palabras[v.at].start : (v.at / 20) * (frames / 30))) * 30) - 3));
  let k = 0;
  for (let i = 0; i < vis.length; i++) if (frame >= ini[i]) k = i;
  const fin = (i: number) => (i + 1 < vis.length ? ini[i + 1] : frames + 10);
  // El visual anterior se queda debajo mientras entra el nuevo, para que nunca se vea un fotograma vacío.
  const prev = k > 0 && frame - ini[k] < 16 ? k - 1 : -1;
  return (
    <AbsoluteFill>
      {prev >= 0 && <UnVisual v={vis[prev]} f={frame - ini[prev]} dur={fin(prev) - ini[prev]} />}
      <AbsoluteFill style={k > 0 ? { clipPath: `inset(0 0 0 ${(1 - ent(frame - ini[k], 0, 9)) * 100}%)` } : undefined}>
        <UnVisual v={vis[k]} f={frame - ini[k]} dur={fin(k) - ini[k]} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
