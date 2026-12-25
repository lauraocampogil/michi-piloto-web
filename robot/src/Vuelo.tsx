import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/fraunces/900-italic.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/montserrat/900-italic.css";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * «Michi Piloto» — cuaderno de vuelo: papel crema con trama de puntos, tinta azul marino,
 * un solo acento rojo (la bufanda del Michi), etiquetas en mono como instrumentos de cabina,
 * palabras grandes en serif itálica y un avión de papel que cruza para cambiar de escena.
 */
type Palabra = { start: number; end: number };
type Meme = { w: string; michi?: "sorprendido" | "guino" | "senalando"; texto?: string; emoji?: string; lado?: "izq" | "der" };
type Golpe = { w: string; fondo?: "rojo" | "tinta" | "papel"; ver?: string };
type Base = { tension?: number; segundos: number; texto: string; clave?: string; voz?: string; palabras?: Palabra[]; etiqueta?: string; golpes?: Golpe[]; memes?: Meme[] };
export type EscenaVuelo =
  | (Base & { tipo: "pantalla"; img: string; mov?: "subir" | "zoom" | "bajar"; foco?: number })
  | (Base & { tipo: "billete"; vuelo: string; desde: string; hasta: string; destino: string })
  | (Base & { tipo: "dato"; grande: string; pie: string; icono?: string })
  | (Base & { tipo: "app"; icono: string; captura?: string; nombre: string; chips?: string[] })
  | (Base & { tipo: "michi"; pose: string; sello?: string })
  | (Base & { tipo: "frase"; noche?: boolean; grande?: string })
  | (Base & { tipo: "gancho"; partes: { hasta: string; fondo: "papel" | "tinta" | "rojo"; serif?: boolean; michi?: string }[] });

export type VueloProps = { escenas: EscenaVuelo[]; musica?: string; musicaInicio?: number };

const PAPEL = "#F4F4F6";
const PAPEL2 = "#FFFFFF";
const TINTA = "#0E0E10";
const ROJO = "#FF5A1F";
const SUAVE = "#8E8E93";
const SANS = "Inter, Helvetica, sans-serif";
const TITULAR = { fontFamily: "Inter, Helvetica, sans-serif", fontWeight: 800, letterSpacing: -4 } as const;
const SERIF = "Fraunces, Georgia, serif";
const MONO = "'JetBrains Mono', monospace";
const suave = Easing.bezier(0.22, 1, 0.36, 1);
const ent = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
const muelle = (f: number, fps: number, d = 0, damping = 13, stiffness = 170) => spring({ frame: f - d, fps, config: { damping, stiffness } });
const norm = (w: string) => w.toLowerCase().replace(/[^a-záéíóúñü0-9%$€]/gi, "");

// ---------- elementos fijos ----------

const Papel: React.FC<{ noche?: boolean }> = ({ noche }) => (
  <AbsoluteFill style={{ background: noche ? TINTA : PAPEL }}>
  </AbsoluteFill>
);

/** Etiqueta de instrumento arriba a la izquierda (ALT, VUELO…), pequeña y en mono. */
const Instrumento: React.FC<{ texto?: string; noche?: boolean }> = ({ texto, noche }) => {
  const frame = useCurrentFrame();
  if (!texto) return null;
  return (
    <div style={{ position: "absolute", left: 70, top: 80, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: noche ? "rgba(242,235,221,0.55)" : SUAVE, opacity: ent(frame, 4, 14) }}>
      {texto.toUpperCase()}
    </div>
  );
};

// ---------- subtítulo: frase clave palabra a palabra ----------

const Clave: React.FC<{ e: EscenaVuelo; frames: number; top: number; noche?: boolean; tam?: number }> = ({ e, frames, top, noche, tam = 64 }) => {
  const frame = useCurrentFrame();
  const clave = (e.clave ?? "").trim();
  if (!clave) return null;
  const pc = clave.split(" ");
  const pt = e.texto.split(" ").map(norm);
  let ini = -1;
  for (let i = 0; i + pc.length <= pt.length; i++) if (pc.every((w, j) => norm(w) === pt[i + j])) { ini = i; break; }
  const tiempos = pc.map((_, j) => (e.palabras && ini >= 0 && e.palabras[ini + j] ? e.palabras[ini + j].start * 30 : 4 + (j / pc.length) * Math.min(frames * 0.55, pc.length * 8)));
  return (
    <div style={{ position: "absolute", top, left: 70, right: 70, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: tam, lineHeight: 1.18, letterSpacing: -0.5, color: noche ? PAPEL : TINTA }}>
      {pc.map((w, j) => {
        const p = ent(frame, tiempos[j] - 1, tiempos[j] + 7);
        const marca = w.includes("*");
        return (
          <span key={j} style={{ display: "inline-block", marginRight: 18, opacity: p, transform: `translateY(${(1 - p) * 22}px)`, filter: `blur(${(1 - p) * 6}px)`, color: marca ? ROJO : undefined, fontWeight: marca ? 800 : undefined, fontSize: marca ? tam * 1.18 : undefined }}>
            {w.replace(/\*/g, "")}
          </span>
        );
      })}
    </div>
  );
};


// ---------- subtítulos completos (toda la voz en pantalla) ----------

const Subtitulos: React.FC<{ e: EscenaVuelo; frames: number; noche?: boolean }> = ({ e, frames, noche }) => {
  // Estilo "clips": mayúsculas gruesas en itálica, sin caja, 1-3 palabras; cada palabra entra con un pequeño golpe al decirla.
  const frame = useCurrentFrame();
  const palabras = e.texto.replace(/\*/g, "").split(" ");
  // En pantalla, "cero cero uno" se lee como "001" (la voz lo dice en palabras).
  const mostrar = palabras.slice();
  for (let k = 0; k + 2 < mostrar.length; k++) {
    if (/^cero$/i.test(mostrar[k]) && /^cero$/i.test(mostrar[k + 1]) && /^(uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)[:.,]?$/i.test(mostrar[k + 2])) {
      const n = { uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 }[mostrar[k + 2].toLowerCase().replace(/[:.,]/g, "") as "uno"];
      mostrar[k] = "00" + n + (mostrar[k + 2].match(/[:.,]$/)?.[0] ?? "");
      mostrar[k + 1] = "";
      mostrar[k + 2] = "";
    }
  }
  // "dos mil veintiuno" → "2021" en pantalla
  for (let k = 0; k + 2 < mostrar.length; k++) {
    if (/^dos$/i.test(mostrar[k]) && /^mil$/i.test(mostrar[k + 1]) && /^veinti(uno|dós|dos|trés|tres|cuatro|cinco|séis|seis)[,.]?$/i.test(mostrar[k + 2])) {
      const m = { uno: 1, dós: 2, dos: 2, trés: 3, tres: 3, cuatro: 4, cinco: 5, séis: 6, seis: 6 }[mostrar[k + 2].toLowerCase().replace(/^veinti/, "").replace(/[,.]/g, "") as "uno"];
      mostrar[k] = "20" + (20 + m) + (mostrar[k + 2].match(/[,.]$/)?.[0] ?? ""); mostrar[k + 1] = ""; mostrar[k + 2] = "";
    }
  }
  const grupos: { w: string[]; desde: number }[] = [];
  let act: string[] = [];
  let desde = 0;
  palabras.forEach((w, i) => {
    if (!mostrar[i]) { act.push(w); return; }
    const visibles = act.map((_, k) => mostrar[desde + k]).filter(Boolean);
    const largo = [...visibles, mostrar[i]].join(" ").length;
    const ultimo = visibles[visibles.length - 1] ?? "";
    const corte = visibles.length && (visibles.length >= 3 || largo > 16 || /[.,:;?!…]$/.test(ultimo));
    if (corte) { grupos.push({ w: act, desde }); act = []; desde = i; }
    act.push(w);
  });
  if (act.length) grupos.push({ w: act, desde });
  const ini = palabras.map((_, i) => (e.palabras && e.palabras[i] ? e.palabras[i].start * 30 : 3 + (i / palabras.length) * (frames - 10)));
  const g = Math.max(0, grupos.findIndex((gr, k) => k === grupos.length - 1 || frame < ini[grupos[k + 1].desde]));
  const gr = grupos[g];
  const color = noche ? "#FFFFFF" : TINTA;
  const sombra = noche ? "0 6px 18px rgba(0,0,0,0.45)" : "0 6px 16px rgba(27,42,74,0.18)";
  const borde = noche ? "0px" : `10px ${PAPEL2}`;
  // Tipografía cinética: cada grupo de palabras tiene su propia animación y su propio estilo de letra
  // (como en los edits de TikTok), pero siempre se lee toda la voz.
  let semilla = (e.texto.length * 7 + g * 13) % 6;
  if (semilla === 5) semilla = 0;
  if (e.tipo === "pantalla" && semilla === 3) semilla = 2;
  const vis = gr.w.map((_, j) => gr.desde + j).filter((i) => mostrar[i] && frame - (ini[i] - 1) >= 0);
  const t0 = frame - (ini[gr.desde] - 1);
  const base: React.CSSProperties = { fontFamily: SANS, fontWeight: 800, color, textShadow: sombra, WebkitTextStroke: borde, paintOrder: "stroke fill", display: "inline-block" };
  const caja = (hijos: React.ReactNode, extra: React.CSSProperties = {}) => <div style={{ position: "absolute", left: 40, right: 40, top: 1180, textAlign: "center", lineHeight: 1.0, ...extra }}>{hijos}</div>;
  const tt = (i: number) => frame - (ini[i] - 1);
  if (semilla === 1 && vis.length >= 2) {
    // mezcla: palabras en negrita y la última en cursiva serif, girada y en azul
    return caja(vis.map((i, k) => {
      const ult = k === vis.length - 1 && i === gr.desde + gr.w.length - 1;
      const p = ent(tt(i), 0, 6);
      return <span key={i} style={{ ...base, marginRight: 20, fontSize: ult ? 120 : 100, letterSpacing: ult ? -2 : -3, ...(ult ? { fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, color: ROJO, transform: `rotate(-7deg) translateY(${(1 - p) * 40}px) scale(${0.8 + 0.2 * p})` } : { transform: `translateY(${(1 - p) * -30}px)` }), opacity: p }}>{mostrar[i]}</span>;
    }));
  }
  if (semilla === 2) {
    // ancho: mayúsculas que se estiran y se cierran
    return caja(vis.map((i) => {
      const p = ent(tt(i), 0, 9);
      return <span key={i} style={{ ...base, marginRight: 22, fontSize: 108, textTransform: "uppercase", letterSpacing: 24 - 26 * p, transform: `scaleX(${1.5 - 0.5 * p})`, opacity: ent(tt(i), 0, 3) }}>{mostrar[i]}</span>;
    }));
  }
  if (semilla === 3) {
    // contorno: una palabra por línea, en hueco, que se rellena al decirla
    return caja(vis.map((i) => {
      const p = ent(tt(i), 2, 8);
      return <div key={i} style={{ position: "relative", height: 112 }}><span style={{ ...base, fontSize: 118, textTransform: "uppercase", letterSpacing: -4, color: "transparent", WebkitTextStroke: `4px ${noche ? "#fff" : TINTA}`, textShadow: "none", transform: `translateX(${(1 - ent(tt(i), 0, 6)) * (i % 2 ? 160 : -160)}px)` }}>{mostrar[i]}</span><span style={{ ...base, position: "absolute", left: 0, right: 0, fontSize: 118, textTransform: "uppercase", letterSpacing: -4, clipPath: `inset(0 ${100 - p * 100}% 0 0)` }}>{mostrar[i]}</span></div>;
    }), { top: 1120 });
  }
  if (semilla === 4) {
    // máquina de escribir, letra a letra, con cursor
    const txt = vis.map((i) => mostrar[i]).join(" ");
    const tot = gr.w.map((_, j) => mostrar[gr.desde + j]).filter(Boolean).join(" ");
    const n = Math.min(tot.length, Math.max(0, Math.floor(t0 * 1.6)), txt.length + 2);
    return caja(<span style={{ ...base, fontSize: 100, letterSpacing: -3, fontFamily: SANS }}>{tot.slice(0, n)}<span style={{ display: "inline-block", width: 10, height: 90, marginLeft: 6, background: ROJO, verticalAlign: "-10%", opacity: frame % 16 < 9 ? 1 : 0 }} /></span>);
  }
  if (semilla === 5 && vis.length) {
    // círculo: la palabra más larga gira alrededor y el grupo se lee en el centro
    const larga = vis.map((i) => mostrar[i]).sort((x, y) => y.length - x.length)[0].replace(/[.,:;?!…«»]/g, "").toUpperCase();
    const anillo = Array(Math.max(2, Math.ceil(28 / (larga.length + 2)))).fill(larga).join(" · ") + " · ";
    return caja(
      <div style={{ position: "relative", width: 560, height: 560, margin: "0 auto" }}>
        <svg width={560} height={560} style={{ position: "absolute", inset: 0, transform: `rotate(${frame * 1.6}deg) scale(${0.7 + 0.3 * ent(t0, 0, 8)})`, opacity: ent(t0, 0, 6) }}>
          <defs><path id={`c${g}`} d="M280,280 m-230,0 a230,230 0 1,1 460,0 a230,230 0 1,1 -460,0" /></defs>
          <text style={{ fontFamily: SANS, fontWeight: 800, fontSize: 62, letterSpacing: 4, fill: ROJO }}><textPath href={`#c${g}`}>{anillo}</textPath></text>
        </svg>
        <div style={{ position: "absolute", left: 70, right: 70, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "0 16px" }}>
          {vis.map((i) => <span key={i} style={{ ...base, fontSize: 76, letterSpacing: -2, opacity: ent(tt(i), 0, 4) }}>{mostrar[i]}</span>)}
        </div>
      </div>, { top: 1000 });
  }
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1240, textAlign: "center", lineHeight: 1.02 }}>
      {gr.w.map((w, j) => {
        const i = gr.desde + j;
        const t = frame - (ini[i] - 1);
        if (t < 0 || !mostrar[i]) return null;
        const golpe = interpolate(t, [0, 3, 7], [1.25, 0.96, 1], { extrapolateRight: "clamp" });
        return (
          <span key={i} style={{ display: "inline-block", marginRight: j < gr.w.length - 1 ? 22 : 0, fontFamily: SANS, fontWeight: 800, fontSize: 104, letterSpacing: -3, color, textShadow: sombra, WebkitTextStroke: borde, paintOrder: "stroke fill", transform: `scale(${golpe})`, opacity: interpolate(t, [0, 2], [0, 1], { extrapolateRight: "clamp" }) }}>
            {mostrar[i]}
          </span>
        );
      })}
    </div>
  );
};

// ---------- escenas ----------

const Pantalla: React.FC<{ e: Extract<EscenaVuelo, { tipo: "pantalla" }>; frames: number }> = ({ e, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 0, 15, 150);
  const t = frame / frames;
  const mov = e.mov ?? "subir";
  const y = mov === "subir" ? interpolate(t, [0, 1], [40, -60]) : mov === "bajar" ? interpolate(t, [0, 1], [-40, 40]) : 0;
  const z = mov === "zoom" ? interpolate(t, [0, 1], [1, 1.08]) : 1;
  const ancho = 620;
  return (
    <>
      <div style={{ position: "absolute", left: (1080 - ancho) / 2, top: 170 + y + (1 - s) * 120, width: ancho, height: ancho * (2330 / 1075), borderRadius: 46, overflow: "hidden", boxShadow: "0 40px 90px rgba(27,42,74,0.28)", transform: `scale(${z * (0.92 + 0.08 * s)}) rotate(${(1 - s) * -3}deg)`, opacity: s, transformOrigin: `50% ${(e.foco ?? 0.5) * 100}%` }}>
        <Img src={staticFile(e.img)} style={{ width: "100%" }} />
      </div>
    </>
  );
};

const Billete: React.FC<{ e: Extract<EscenaVuelo, { tipo: "billete" }>; frames: number }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 0, 12, 140);
  const linea = ent(frame, 10, 34);
  const sello = muelle(frame, fps, 30, 9, 260);
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 560, transform: `translateY(${(1 - s) * 400}px) rotate(${(1 - s) * 6 - 2}deg)`, opacity: s }}>
      <div style={{ background: PAPEL2, borderRadius: 36, boxShadow: "0 30px 70px rgba(27,42,74,0.18)", position: "relative", overflow: "hidden" }}>
        <div style={{ background: TINTA, color: PAPEL, padding: "26px 44px", display: "flex", justifyContent: "space-between", fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4 }}>
          <span>TARJETA DE EMBARQUE</span><span style={{ color: ROJO }}>✈</span>
        </div>
        <div style={{ padding: "40px 44px 30px" }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 46, letterSpacing: 5, color: ROJO }}>{e.vuelo}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 22 }}>
            <span style={{ ...TITULAR, fontSize: 92 }}>{e.desde}</span>
            <div style={{ flex: 1, position: "relative", height: 10 }}>
              <div style={{ position: "absolute", left: 0, top: 4, width: `${linea * 100}%`, borderTop: `5px dotted ${TINTA}` }} />
              <div style={{ position: "absolute", left: `calc(${linea * 100}% - 26px)`, top: -26, fontSize: 48, color: ROJO }}>✈</div>
            </div>
            <span style={{ ...TITULAR, fontSize: 92 }}>{e.hasta}</span>
          </div>
        </div>
        <div style={{ borderTop: `4px dashed rgba(27,42,74,0.25)`, margin: "0 30px" }} />
        <div style={{ padding: "28px 44px 40px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 4, color: SUAVE }}>DESTINO</div>
            <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 52, marginTop: 6 }}>{e.destino}</div>
          </div>
          <div style={{ border: `7px solid ${ROJO}`, color: ROJO, borderRadius: 18, padding: "10px 22px", fontFamily: MONO, fontWeight: 700, fontSize: 40, letterSpacing: 4, transform: `rotate(-10deg) scale(${sello * 1})`, opacity: sello }}>
            EMBARCA
          </div>
        </div>
      </div>
    </div>
  );
};

const Dato: React.FC<{ e: Extract<EscenaVuelo, { tipo: "dato" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 2, 10, 150);
  return (
    <div style={{ position: "absolute", top: e.icono ? 560 : 700, left: 0, right: 0, textAlign: "center" }}>
      {e.icono && <Img src={staticFile(e.icono)} style={{ width: 150, height: 150, borderRadius: 36, boxShadow: "0 16px 34px rgba(27,42,74,0.22)", marginBottom: 40, transform: `scale(${s})` }} />}
      <div style={{ ...TITULAR, fontSize: 210, color: ROJO, lineHeight: 1, transform: `scale(${0.7 + 0.3 * s})`, opacity: s }}>{e.grande}</div>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: SUAVE, marginTop: 26, opacity: ent(frame, 10, 22) }}>{e.pie.toUpperCase()}</div>
    </div>
  );
};

const Michi: React.FC<{ e: Extract<EscenaVuelo, { tipo: "michi" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 0, 11, 170);
  const flota = Math.sin(frame / 13) * 8;
  const sello = muelle(frame, fps, 12, 8, 260);
  return (
    <>
      <div style={{ position: "absolute", left: 310, top: 1500, width: 460, height: 60, borderRadius: "50%", background: "rgba(27,42,74,0.13)", filter: "blur(12px)", transform: `scale(${s})` }} />
      <Img src={staticFile(`michi/${e.pose}.png`)} style={{ position: "absolute", width: 760, left: 160, top: 760 + flota, transform: `scale(${s})`, transformOrigin: "50% 90%" }} />
      {e.sello && (
        <div style={{ position: "absolute", top: 640, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ display: "inline-block", border: `9px solid ${ROJO}`, color: ROJO, borderRadius: 22, padding: "12px 34px", fontFamily: MONO, fontWeight: 700, fontSize: 64, letterSpacing: 6, transform: `rotate(-8deg) scale(${1.6 - 0.6 * sello})`, opacity: sello }}>{e.sello}</span>
        </div>
      )}
    </>
  );
};


/** La app real de la que hablamos: su icono, su nombre y una captura de su ficha en la tienda. */
const AppReal: React.FC<{ e: Extract<EscenaVuelo, { tipo: "app" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = muelle(frame, fps, 0, 14, 140);
  const i = muelle(frame, fps, 6, 10, 200);
  return (
    <>
      {e.captura && (
        <div style={{ position: "absolute", left: 540, top: 250 + (1 - c) * 120, width: 440, height: 950, borderRadius: 44, overflow: "hidden", boxShadow: "0 36px 80px rgba(27,42,74,0.25)", transform: `rotate(${4 - (1 - c) * 6}deg)`, opacity: c }}>
          <Img src={staticFile(e.captura)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 110, top: 560, transform: `scale(${i}) rotate(${(1 - i) * -12}deg)`, transformOrigin: "50% 50%" }}>
        <Img src={staticFile(e.icono)} style={{ width: 380, height: 380, borderRadius: 88, boxShadow: "0 30px 70px rgba(27,42,74,0.3)", display: "block" }} />
      </div>
      <div style={{ position: "absolute", left: 110, top: 990, opacity: ent(frame, 10, 20) }}>
        <div style={{ ...TITULAR, fontSize: 96, color: TINTA, lineHeight: 1 }}>{e.nombre}</div>
        <div style={{ display: "flex", gap: 12, marginTop: 22, flexWrap: "wrap", width: 420 }}>
          {(e.chips || []).map((t, k) => (
            <span key={k} style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 2, color: PAPEL, background: TINTA, borderRadius: 12, padding: "8px 14px", opacity: ent(frame, 14 + k * 5, 22 + k * 5) }}>{t}</span>
          ))}
        </div>
      </div>
    </>
  );
};

/** Avión de papel que cruza la pantalla al empezar cada escena (cortinilla). */
const AvionPapel: React.FC<{ alto?: boolean }> = ({ alto }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, 36], [0, 1], { extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0.1, 0.4, 1) });
  if (frame > 40) return null;
  const x = -240 + t * 1560, y = (alto ? 700 : 1500) - t * (alto ? 520 : 1000);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 1 - ent(frame, 32, 40) }}>
        <path d={`M ${-240 + 110} ${(alto ? 700 : 1500) + 60} Q ${x * 0.6} ${y + 160} ${x + 60} ${y + 90}`} stroke={ROJO} strokeWidth={7} strokeDasharray="4 22" strokeLinecap="round" fill="none" />
      </svg>
      <svg width="260" height="260" viewBox="0 0 100 100" style={{ position: "absolute", left: x, top: y, transform: `rotate(${-28 + Math.sin(frame / 3) * 4}deg)`, opacity: 1 - ent(frame, 34, 40), filter: "drop-shadow(0 12px 14px rgba(0,0,0,0.18))" }}>
        <path d="M5 50 L95 15 L60 90 L48 60 Z" fill="#FFFFFF" stroke={TINTA} strokeWidth="3" strokeLinejoin="round" />
        <path d="M48 60 L95 15" stroke={TINTA} strokeWidth="3" />
        <path d="M48 60 L60 90 L54 64 Z" fill={ROJO} />
      </svg>
    </>
  );
};


// ---------- gancho: los 3 primeros segundos, palabra a palabra, con el fondo cambiando de color ----------
const Gancho: React.FC<{ e: Extract<EscenaVuelo, { tipo: "gancho" }>; frames: number }> = ({ e, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ws = e.texto.split(" ");
  const t = (i: number) => (e.palabras && e.palabras[i] ? Math.round(e.palabras[i].start * 30) : Math.round((i / ws.length) * frames * 0.85));
  // límites de cada parte (índice de su última palabra)
  let desde = 0;
  const partes = e.partes.map((p) => { const fin = ws.findIndex((w, i) => i >= desde && norm(w) === norm(p.hasta)); const r = { ...p, ini: desde, fin: fin < 0 ? ws.length - 1 : fin }; desde = r.fin + 1; return r; });
  const actual = [...partes].reverse().find((p) => frame >= t(p.ini) - 1) || partes[0];
  const fondo = actual.fondo === "tinta" ? TINTA : actual.fondo === "rojo" ? ROJO : PAPEL2;
  const color = actual.fondo === "papel" ? TINTA : PAPEL;
  // Como wsdmr: solo 1-3 palabras a la vez, enormes; en la parte serif se ve la frase entera.
  const idx = ws.slice(actual.ini, actual.fin + 1).map((w, k) => ({ w, f: t(actual.ini + k), k }));
  const grupos: typeof idx[] = [];
  idx.forEach((x) => { const g = grupos[grupos.length - 1]; if (actual.serif) { if (!g) grupos.push([x]); else g.push(x); return; } if (!g || g.length >= 3 || /[…,.:]$/.test(g[g.length - 1].w)) grupos.push([x]); else g.push(x); });
  const grupo = [...grupos].reverse().find((g) => frame >= g[0].f - 1) || grupos[0];
  const visibles = grupo.filter((x) => frame >= x.f - 1);
  const tf = frame - t(actual.ini);
  const tam = actual.serif ? 150 : 118;
  return (
    <AbsoluteFill style={{ background: fondo }}>
      {actual.michi && <Img src={staticFile(`michi/${actual.michi}.png`)} style={{ position: "absolute", width: 640, left: 220, top: 980 + Math.sin(frame / 10) * 6, transform: `scale(${muelle(tf, fps, 0, 11, 200)})`, transformOrigin: "50% 100%" }} />}
      <div style={{ position: "absolute", top: actual.michi ? 470 : 760, left: 70, right: 70, textAlign: "center", lineHeight: 1.04 }}>
        {visibles.map((x, k) => (
          <span key={k} style={{ display: "inline-block", margin: "0 18px", color, fontFamily: SANS, fontWeight: 800, fontSize: tam, letterSpacing: -4, transform: `scale(${interpolate(frame - x.f, [-1, 2, 6], [1.15, 0.97, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>{x.w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Escena: React.FC<{ e: EscenaVuelo; frames: number }> = ({ e, frames }) => {
  const frame = useCurrentFrame();
  const noche = e.tipo === "frase" && e.noche;
  let cuerpo: React.ReactNode = null;
  let top = 1660;
  if (e.tipo === "gancho") return (<AbsoluteFill><Gancho e={e} frames={frames} /><Memes e={e} /><Golpes e={e} /></AbsoluteFill>);
  if (e.tipo === "pantalla") { cuerpo = <Pantalla e={e} frames={frames} />; top = -999; }
  else if (e.tipo === "billete") { cuerpo = <Billete e={e} frames={frames} />; top = 300; }
  else if (e.tipo === "dato") { cuerpo = <Dato e={e} />; top = 420; }
  else if (e.tipo === "app") { cuerpo = <AppReal e={e} />; top = -999; }
  else if (e.tipo === "michi") { cuerpo = <Michi e={e} />; top = 360; }
  else if (e.tipo === "frase") {
    cuerpo = e.grande ? (
      <div style={{ position: "absolute", top: 640, left: 60, right: 60, textAlign: "center", ...TITULAR, fontSize: 118, lineHeight: 1, color: noche ? PAPEL : TINTA, transform: `scale(${0.85 + 0.15 * ent(frame, 2, 14)})`, opacity: ent(frame, 2, 10) }}>{e.grande}</div>
    ) : null;
    top = e.grande ? 1020 : 820;
  }
  return (
    <AbsoluteFill>
      <Papel noche={noche} />
      {cuerpo}
      {top > 0 && <Clave e={e} frames={frames} top={top} noche={noche} tam={e.tipo === "frase" && !e.grande ? 84 : 64} />}
      <Subtitulos e={e} frames={frames} noche={noche} />
      <Instrumento texto={e.etiqueta} noche={noche} />
      <Memes e={e} />
      <Golpes e={e} />
    </AbsoluteFill>
  );
};


// ---------- golpes: la palabra clave a pantalla completa, con el fondo cambiando de color ----------
export const momentosGolpe = (e: EscenaVuelo) => {
  const ws = e.texto.replace(/\*/g, "").split(" ").map(norm);
  let desde = 0;
  return (e.golpes || []).map((g) => {
    const i = ws.indexOf(norm(g.w), desde);
    if (i >= 0) desde = i + 1;
    const p = i >= 0 && e.palabras ? e.palabras[i] : undefined;
    const ini = p ? Math.round(p.start * 30) - 1 : 0;
    const fin = p ? Math.max(ini + 16, Math.round(p.end * 30) + 9) : 0;
    return { g, ini, fin, ok: !!p };
  }).filter((m) => m.ok);
};
export const Golpes: React.FC<{ e: EscenaVuelo }> = ({ e }) => {
  const frame = useCurrentFrame();
  const m = momentosGolpe(e).find((x) => frame >= x.ini && frame < x.fin);
  if (!m) return null;
  const t = frame - m.ini;
  const fondo = m.g.fondo === "papel" ? PAPEL2 : m.g.fondo === "tinta" ? TINTA : ROJO;
  const color = m.g.fondo === "papel" ? TINTA : PAPEL;
  const txt = m.g.ver || m.g.w;
  const tam = Math.min(240, Math.floor(1700 / Math.max(4, txt.length)));
  return (
    <AbsoluteFill style={{ background: fondo, alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...TITULAR, fontSize: tam, lineHeight: 0.95, color, textAlign: "center", padding: "0 60px", letterSpacing: -2, transform: `scale(${interpolate(t, [0, 3, 7], [1.35, 0.95, 1], { extrapolateRight: "clamp" })}) rotate(${interpolate(t, [0, 6], [-4, 0], { extrapolateRight: "clamp" })}deg)` }}>{txt}</div>
    </AbsoluteFill>
  );
};
// Ducking: la música sube en los huecos y baja (sin cortes) en cuanto entra la voz.
// Tensión de película: cada escena tiene su intensidad (0 = silencio total, 1.3 = la música explota).
export const tensionDe = (e: EscenaVuelo, i: number, total: number) => {
  if (e.tension !== undefined) return e.tension;
  if (e.tipo === "gancho") return 1;
  if (e.tipo === "billete") return 1.15;
  if (e.tipo === "frase" && e.noche) return i === total - 1 ? 0.9 : 0;
  if (e.tipo === "frase") return 1.3;
  if (e.tipo === "michi") return e.sello ? 1.3 : 0.6;
  if (e.tipo === "pantalla") return 0.75;
  return 0.8;
};
export const volumenMusica = (f: number, voces: [number, number][], hayVoz: boolean, golpes: number[] = [], tramos: [number, number, number][] = [], pisoHasta = 0) => {
  // Los primeros segundos (el gancho): la música entra arriba desde el frame 0, sin bajar bajo la voz.
  if (f < pisoHasta && !voces.some(([a, b]) => f >= a - 3 && f <= b + 3)) return interpolate(f, [0, 3, pisoHasta], [0.6, 0.4, 0.3], { extrapolateRight: "clamp" });
  // multiplicador de la escena, con fundidos de 10 frames entre escenas
  let mult = 1;
  for (let k = 0; k < tramos.length; k++) {
    const [a, b, t] = tramos[k];
    if (f >= a && f < b) {
      const prev = k > 0 ? tramos[k - 1][2] : t;
      mult = t === 0 ? interpolate(f, [a, a + 6], [prev, 0], { extrapolateRight: "clamp" }) : prev === 0 ? t * 1.15 : interpolate(f, [a, a + 10], [prev, t], { extrapolateRight: "clamp" });
      break;
    }
  }
  const hablando = voces.some(([a, b]) => f >= a - 3 && f <= b + 3);
  const v = volumenBase(f, voces, hayVoz, golpes) * mult;
  return hablando ? Math.min(v, 0.1) : Math.min(0.55, v);
};
const volumenBase = (f: number, voces: [number, number][], hayVoz: boolean, golpes: number[] = []) => {
  if (!hayVoz) return 0.4;
  // Tensión: la música se corta justo antes de cada palabra clave y vuelve de golpe, más fuerte.
  for (const g of golpes) {
    if (f >= g - 10 && f < g) return interpolate(f, [g - 10, g - 6], [0.24, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    if (f >= g && f < g + 26) return interpolate(f, [g, g + 26], [0.75, 0.3], { extrapolateRight: "clamp" });
  }
  let cerca = 99;
  for (const [a, b] of voces) { if (f >= a - 4 && f <= b + 4) { cerca = 0; break; } cerca = Math.min(cerca, Math.abs(f - a), Math.abs(f - b)); }
  const bajo = 0.24, alto = 0.6;
  return cerca === 0 ? bajo : bajo + (alto - bajo) * Math.min(1, (cerca - 4) / 8);
};
export const BarraVuelo: React.FC<{ total: number }> = ({ total }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${(frame / total) * 100}%`, background: ROJO }} />;
};

// ---------- memes: pegatinas de reacción del Michi, estilo Gen Z ----------
const momentosMeme = (e: EscenaVuelo) => {
  const ws = e.texto.replace(/\*/g, "").split(" ").map(norm);
  let desde = 0;
  return (e.memes || []).map((m) => {
    const i = ws.indexOf(norm(m.w), desde);
    if (i >= 0) desde = i + 1;
    const p = i >= 0 && e.palabras ? e.palabras[i] : undefined;
    const ini = p ? Math.round(p.start * 30) : 0;
    return { m, ini, fin: ini + 40, ok: !!p };
  }).filter((x) => x.ok);
};
const pegatina = "drop-shadow(0 0 0 #fff) drop-shadow(5px 0 0 #fff) drop-shadow(-5px 0 0 #fff) drop-shadow(0 5px 0 #fff) drop-shadow(0 -5px 0 #fff) drop-shadow(0 14px 18px rgba(0,0,0,0.25))";
const Memes: React.FC<{ e: EscenaVuelo }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {momentosMeme(e).filter((x) => frame >= x.ini && frame < x.fin).map((x, k) => {
        const t = frame - x.ini;
        const s = muelle(t, fps, 0, 9, 260) * interpolate(t, [32, 40], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const izq = x.m.lado === "izq";
        const temblor = t < 10 ? Math.sin(t * 2.4) * 6 : 0;
        return (
          <div key={k} style={{ position: "absolute", top: 640, [izq ? "left" : "right"]: 40, width: 420, textAlign: "center", transform: `scale(${s}) rotate(${(izq ? -8 : 8) + temblor}deg)`, transformOrigin: izq ? "0% 100%" : "100% 100%" }}>
            {x.m.texto && <div style={{ display: "inline-block", background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 800, fontSize: 50, padding: "10px 22px", borderRadius: 18, boxShadow: "0 10px 20px rgba(0,0,0,0.2)", marginBottom: -10, position: "relative", zIndex: 2, whiteSpace: "nowrap" }}>{x.m.texto}</div>}
            {x.m.michi && <Img src={staticFile(`michi/${x.m.michi}.png`)} style={{ width: 360, display: "block", margin: "0 auto", filter: pegatina }} />}
            {x.m.emoji && <div style={{ fontFamily: "'Noto Color Emoji', 'Apple Color Emoji', sans-serif", fontSize: x.m.michi ? 120 : 190, lineHeight: 1, filter: pegatina, ...(x.m.michi ? { position: "absolute", top: 70, [izq ? "right" : "left"]: 0, transform: "rotate(-12deg)" } : {}) }}>{x.m.emoji}</div>}
          </div>
        );
      })}
    </>
  );
};

export const Vuelo: React.FC<VueloProps> = ({ escenas, musica, musicaInicio }) => {
  const { fps } = useVideoConfig();
  let desde = 0;
  const hayVoz = escenas.some((e) => e.voz);
  // Momentos con voz en la línea de tiempo completa, para bajar la música mientras habla el Michi.
  const voces: [number, number][] = [];
  const golpesT: number[] = [];
  const tramos: [number, number, number][] = [];
  { let d = 0; escenas.forEach((e, i) => { const du = Math.round(e.segundos * fps); let t = tensionDe(e, i, escenas.length); if (e.tipo === "pantalla") { const ps = escenas.map((x, j) => x.tipo === "pantalla" ? j : -1).filter((j) => j >= 0); t = 0.65 + 0.45 * (ps.indexOf(i) / Math.max(1, ps.length - 1)); } tramos.push([d, d + du, t]); d += du; }); }
  { let d = 0; escenas.forEach((e) => { (e.palabras || []).forEach((p) => voces.push([d + p.start * fps, d + p.end * fps])); momentosGolpe(e).forEach((m) => golpesT.push(d + m.ini)); d += Math.round(e.segundos * fps); }); }
  return (
    <AbsoluteFill style={{ background: PAPEL }}>
      {escenas.map((e, i) => {
        const dur = Math.round(e.segundos * fps);
        const nodo = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <Sequence from={-5} layout="none"><Escena e={e} frames={dur} /></Sequence>
            {i > 0 && (e.tipo === "billete" || e.tipo === "app" || (e.tipo === "frase" && e.noche) || e.tipo === "michi") && <AvionPapel alto={e.tipo === "michi"} />}
            {e.voz && <Audio src={staticFile(e.voz)} />}
            {musica && tensionDe(e, i, escenas.length) === 0 && <><Audio src={staticFile("sfx/latido.wav")} volume={0.55} /><Audio src={staticFile("sfx/dron.wav")} volume={0.35} /></>}
            {i === 0 && <Audio src={staticFile("sfx/boom.wav")} volume={0.7} />}
            {e.tipo === "gancho" && e.palabras && (() => { const ws = e.texto.split(" "); let d0 = 0; return e.partes.slice(1).map((p, k) => { const prevFin = ws.findIndex((w, j) => j >= d0 && norm(w) === norm(e.partes[k].hasta)); d0 = prevFin + 1; const st = e.palabras![d0] ? Math.round(e.palabras![d0].start * 30) : 0; return <Sequence key={"g" + k} from={Math.max(0, st - 1)}><Audio src={staticFile("sfx/boom.wav")} volume={0.55} /><Audio src={staticFile("sfx/click.wav")} volume={0.4} /></Sequence>; }); })()}
            {momentosMeme(e).map((m, k) => <Sequence key={"m" + k} from={Math.max(0, m.ini)}><Audio src={staticFile("sfx/pop.wav")} volume={0.45} /></Sequence>)}
            {momentosGolpe(e).map((m, k) => <Sequence key={k} from={Math.max(0, m.ini)}><Audio src={staticFile("sfx/click.wav")} volume={0.45} /><Audio src={staticFile("sfx/boom.wav")} volume={musica ? 0.55 : 0.35} /></Sequence>)}
            {musica && momentosGolpe(e).map((m, k) => <Sequence key={"r" + k} from={Math.max(0, m.ini - 15)} durationInFrames={15}><Audio src={staticFile("sfx/riser.wav")} volume={0.22} /></Sequence>)}
            <Audio src={staticFile("sfx/whoosh.wav")} volume={0.28} />
            {e.tipo === "pantalla" && <Sequence from={4}><Audio src={staticFile("sfx/pop.wav")} volume={0.3} /></Sequence>}
            {i === escenas.length - 1 && <Sequence from={6}><Audio src={staticFile("sfx/ding.wav")} volume={0.35} /></Sequence>}
            {(e.tipo === "dato" || e.tipo === "app" || (e.tipo === "michi" && e.sello) || e.tipo === "billete") && (
              <Sequence from={e.tipo === "billete" ? 30 : 10}><Audio src={staticFile("sfx/golpe.wav")} volume={0.45} /></Sequence>
            )}
          </Sequence>
        );
        desde += dur;
        return nodo;
      })}
      <BarraVuelo total={escenas.reduce((a, e) => a + Math.round(e.segundos * fps), 0)} />
      {musica && <Audio src={staticFile(musica)} loop startFrom={Math.round((musicaInicio || 0) * fps)} volume={(f) => volumenMusica(f, voces, hayVoz, golpesT, tramos, escenas[0]?.tipo === "gancho" ? tramos[0][1] : 0)} />}
    </AbsoluteFill>
  );
};
