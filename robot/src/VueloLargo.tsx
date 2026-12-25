import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/fraunces/900-italic.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/montserrat/900-italic.css";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Golpes, momentosGolpe, tensionDe, volumenMusica, type EscenaVuelo } from "./Vuelo";
import { Visuales, type Visual } from "./Visuales";

/**
 * «Michi Piloto» en horizontal (YouTube largo, 1920x1080). Mismo cuaderno de vuelo que los Shorts:
 * papel crema, tinta azul marino, acento rojo, Fraunces itálica, Montserrat para subtítulos.
 * Añade la escena «capitulo» para separar las partes del vídeo.
 */
type Capitulo = { tipo: "capitulo"; numero: string; titulo: string; segundos: number; texto: string; voz?: string; palabras?: { start: number; end: number }[]; tension?: number; golpes?: never[] };
type Extra = { segundos: number; texto: string; voz?: string; palabras?: { start: number; end: number }[]; tension?: number; golpes?: { w: string; fondo?: "rojo" | "tinta" | "papel"; ver?: string }[] };
type Lista = Extra & { tipo: "lista"; titulo: string; items: string[] };
type Resenas = Extra & { tipo: "resenas"; titulo: string; items: { e: string; t: string }[] };
type AntesDespues = Extra & { tipo: "antesdespues"; antes: string; despues: string };
type Prompt = Extra & { tipo: "prompt"; paso: string; prompt: string };
type Tabla = Extra & { tipo: "tabla"; titulo: string; filas: [string, string][] };
export type EscenaLarga = (EscenaVuelo | Capitulo | Lista | Resenas | AntesDespues | Prompt | Tabla) & { vis?: Visual[] };
export type VueloLargoProps = { escenas: EscenaLarga[]; musica?: string; musicaInicio?: number };

const PAPEL = "#F2EBDD";
const PAPEL2 = "#FBF7EE";
const TINTA = "#1B2A4A";
const ROJO = "#E2492F";
const SERIF = "Fraunces, Georgia, serif";
const MONO = "'JetBrains Mono', monospace";
const SUB = "Montserrat, Inter, sans-serif";
const suave = Easing.bezier(0.22, 1, 0.36, 1);
const ent = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
const muelle = (f: number, fps: number, d = 0, damping = 13, stiffness = 170) => spring({ frame: f - d, fps, config: { damping, stiffness } });
const norm = (w: string) => w.toLowerCase().replace(/[^a-záéíóúñü0-9%$€]/gi, "");

const Papel: React.FC<{ color?: string }> = ({ color = PAPEL }) => (
  <AbsoluteFill style={{ background: color }}>
    {color === PAPEL && <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(27,42,74,0.13) 1.6px, transparent 1.6px)", backgroundSize: "34px 34px" }} />}
  </AbsoluteFill>
);

// Subtítulos abajo, frases de hasta 6 palabras, palabra activa en rojo.
const Subtitulos: React.FC<{ e: EscenaLarga; frames: number; claro?: boolean }> = ({ e, frames, claro }) => {
  const frame = useCurrentFrame();
  const ws = e.texto.replace(/\*/g, "").split(" ");
  // "cero cero uno" se lee "001"
  const ver = ws.slice();
  for (let k = 0; k + 2 < ver.length; k++) {
    if (/^cero$/i.test(ver[k]) && /^cero$/i.test(ver[k + 1]) && /^(uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)[:.,]?$/i.test(ver[k + 2])) {
      const n = { uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 }[ver[k + 2].toLowerCase().replace(/[:.,]/g, "") as "uno"];
      ver[k] = "00" + n + (/[:.,]$/.test(ver[k + 2]) ? ver[k + 2].slice(-1) : ""); ver[k + 1] = ""; ver[k + 2] = "";
    }
  }
  const t = ws.map((_, i) => (e.palabras && e.palabras[i] ? e.palabras[i].start * 30 : 3 + (i / ws.length) * (frames - 10)));
  const grupos: number[][] = [];
  ver.forEach((w, i) => { if (!w) return; const g = grupos[grupos.length - 1]; if (!g || g.length >= 6 || /[.…?!:]$/.test(ver[g[g.length - 1]])) grupos.push([i]); else g.push(i); });
  const g = [...grupos].reverse().find((x) => frame >= t[x[0]] - 2) || grupos[0];
  if (!g) return null;
  const actual = [...g].reverse().find((i) => frame >= t[i] - 1) ?? g[0];
  return (
    <div style={{ position: "absolute", bottom: 46, left: 0, right: 0, textAlign: "center" }}>
      <span style={{ display: "inline-block", background: "rgba(15,20,35,0.82)", borderRadius: 14, padding: "10px 24px 12px" }}>
        {g.map((i) => (
          <span key={i} style={{ display: "inline-block", margin: "0 7px", fontFamily: SUB, fontStyle: "italic", fontWeight: 900, fontSize: 40, textTransform: "uppercase", color: i === actual ? "#FFC83D" : "#FFFFFF" }}>{ver[i]}</span>
        ))}
      </span>
    </div>
  );
};

const Escena: React.FC<{ e: EscenaLarga; frames: number }> = ({ e, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 0, 14, 160);
  let fondo = PAPEL;
  let claro = false;
  let cuerpo: React.ReactNode = null;

  if (e.vis && e.vis.length) {
    return (
      <AbsoluteFill>
        <Papel />
        <Visuales vis={e.vis} palabras={e.palabras} frames={frames} />
        <Subtitulos e={e} frames={frames} claro={claro} />
      </AbsoluteFill>
    );
  }
  if (e.tipo === "capitulo") {
    fondo = TINTA; claro = true;
    cuerpo = (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, letterSpacing: 10, color: ROJO, opacity: ent(frame, 0, 10) }}>CAPÍTULO {e.numero}</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 150, color: PAPEL, marginTop: 16, transform: `scale(${0.85 + 0.15 * s})`, opacity: s }}>{e.titulo}</div>
      </AbsoluteFill>
    );
  } else if (e.tipo === "gancho") {
    // Mismo gancho que los Shorts: 1-3 palabras enormes, fondo cambiando de color.
    const ws = e.texto.split(" ");
    const tt = (i: number) => (e.palabras && e.palabras[i] ? Math.round(e.palabras[i].start * 30) : Math.round((i / ws.length) * frames * 0.85));
    let desde = 0;
    const partes = e.partes.map((p) => { const fin = ws.findIndex((w, i) => i >= desde && norm(w) === norm(p.hasta)); const r = { ...p, ini: desde, fin: fin < 0 ? ws.length - 1 : fin }; desde = r.fin + 1; return r; });
    const actual = [...partes].reverse().find((p) => frame >= tt(p.ini) - 1) || partes[0];
    fondo = actual.fondo === "tinta" ? TINTA : actual.fondo === "rojo" ? ROJO : PAPEL2;
    const color = actual.fondo === "papel" ? TINTA : PAPEL;
    const idx = ws.slice(actual.ini, actual.fin + 1).map((w, k) => ({ w, f: tt(actual.ini + k) }));
    const grupos: typeof idx[] = [];
    idx.forEach((x) => { const g = grupos[grupos.length - 1]; if (actual.serif) { if (!g) grupos.push([x]); else g.push(x); return; } if (!g || g.length >= 3 || /[…,.:]$/.test(g[g.length - 1].w)) grupos.push([x]); else g.push(x); });
    const grupo = [...grupos].reverse().find((g) => frame >= g[0].f - 1) || grupos[0];
    cuerpo = (
      <>
        {actual.michi && <Img src={staticFile(`michi/${actual.michi}.png`)} style={{ position: "absolute", height: 720, right: 120, bottom: -40 + Math.sin(frame / 10) * 6 }} />}
        <div style={{ position: "absolute", left: 120, right: actual.michi ? 760 : 120, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: actual.michi ? "flex-start" : "center", flexWrap: "wrap", alignContent: "center", textAlign: actual.michi ? "left" : "center" }}>
          {grupo.filter((x) => frame >= x.f - 1).map((x, k) => (
            <span key={k} style={{ display: "inline-block", marginRight: 30, color, fontFamily: actual.serif ? SERIF : SUB, fontStyle: "italic", fontWeight: 900, fontSize: actual.serif ? 190 : 150, textTransform: actual.serif ? "none" : "uppercase", lineHeight: 1.02, transform: `scale(${interpolate(frame - x.f, [-1, 2, 6], [1.15, 0.97, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>{x.w}</span>
          ))}
        </div>
      </>
    );
    return (<AbsoluteFill><Papel color={fondo} />{cuerpo}<Golpes e={e} /></AbsoluteFill>);
  } else if (e.tipo === "billete") {
    cuerpo = (
      <div style={{ position: "absolute", left: 360, top: 200, width: 1200, background: PAPEL2, borderRadius: 30, boxShadow: "0 30px 80px rgba(27,42,74,0.25)", overflow: "hidden", transform: `rotate(${-2 + (1 - s) * -4}deg) scale(${0.9 + 0.1 * s})`, opacity: s }}>
        <div style={{ background: TINTA, color: PAPEL, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 6, padding: "22px 40px" }}>TARJETA DE EMBARQUE</div>
        <div style={{ padding: "36px 50px 46px" }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 56, color: ROJO }}>{e.vuelo}</div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 120, color: TINTA, marginTop: 10 }}>{e.desde} <span style={{ color: ROJO }}>✈</span> {e.hasta}</div>
          <div style={{ fontFamily: MONO, fontSize: 26, color: "#8A8475", marginTop: 20, letterSpacing: 4 }}>DESTINO</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 48, color: TINTA }}>{e.destino}</div>
        </div>
      </div>
    );
  } else if (e.tipo === "app") {
    cuerpo = (
      <>
        <Img src={staticFile(e.icono)} style={{ position: "absolute", left: 220, top: 230, width: 400, borderRadius: 92, boxShadow: "0 30px 70px rgba(27,42,74,0.3)", transform: `scale(${s})` }} />
        <div style={{ position: "absolute", left: 220, top: 680, width: 400, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 90, color: TINTA, opacity: ent(frame, 6, 16) }}>{e.nombre}</div>
        {e.captura && <Img src={staticFile(e.captura)} style={{ position: "absolute", left: 900, top: 90, height: 760, borderRadius: 40, boxShadow: "0 30px 70px rgba(27,42,74,0.3)", transform: `rotate(${4 - 2 * s}deg) translateY(${(1 - ent(frame, 4, 20)) * 80}px)`, opacity: ent(frame, 4, 14) }} />}
        <div style={{ position: "absolute", left: 1460, top: 300, display: "flex", flexDirection: "column", gap: 20 }}>
          {(e.chips || []).map((c, k) => <span key={k} style={{ background: TINTA, color: PAPEL, fontFamily: MONO, fontWeight: 700, fontSize: 34, padding: "14px 26px", borderRadius: 14, opacity: ent(frame, 12 + k * 5, 20 + k * 5) }}>{c}</span>)}
        </div>
      </>
    );
  } else if (e.tipo === "dato") {
    cuerpo = (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 120 }}>
        {e.icono && <Img src={staticFile(e.icono)} style={{ width: 150, borderRadius: 36, marginBottom: 20, opacity: ent(frame, 0, 8) }} />}
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 280, lineHeight: 1, color: ROJO, transform: `scale(${0.7 + 0.3 * s})` }}>{e.grande}</div>
        <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 40, color: TINTA, marginTop: 20, letterSpacing: 3, opacity: ent(frame, 8, 18) }}>{e.pie}</div>
      </AbsoluteFill>
    );
  } else if (e.tipo === "frase") {
    if (e.noche) { fondo = TINTA; claro = true; }
    cuerpo = e.grande ? (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 140 }}>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 170, lineHeight: 1, textAlign: "center", padding: "0 140px", color: e.noche ? PAPEL : TINTA, transform: `scale(${0.85 + 0.15 * s})`, opacity: s }}>{e.grande}</div>
      </AbsoluteFill>
    ) : null;
  } else if (e.tipo === "pantalla") {
    const t = frame / frames;
    const y = e.mov === "zoom" ? 0 : interpolate(t, [0, 1], [30, -50]);
    const z = e.mov === "zoom" ? interpolate(t, [0, 1], [1, 1.1]) : 1;
    cuerpo = (
      <>
        <div style={{ position: "absolute", left: 1100, top: 30 + y + (1 - s) * 80, height: 780, width: 780 * (1075 / 2330), borderRadius: 44, overflow: "hidden", boxShadow: "0 40px 90px rgba(27,42,74,0.28)", transform: `scale(${z})`, transformOrigin: `50% ${(e.foco ?? 0.5) * 100}%`, opacity: s }}>
          <Img src={staticFile(e.img)} style={{ width: "100%" }} />
        </div>
        {e.etiqueta && <div style={{ position: "absolute", left: 200, top: 360, width: 760, fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 96, lineHeight: 1.02, color: TINTA, opacity: ent(frame, 4, 14) }}>{e.etiqueta.replace(/^.*·\s*/, "")}</div>}
        {e.etiqueta && <div style={{ position: "absolute", left: 200, top: 300, fontFamily: MONO, fontWeight: 700, fontSize: 32, color: ROJO, letterSpacing: 4, textTransform: "uppercase" }}>{e.etiqueta.split("·")[0]}</div>}
      </>
    );
  } else if (e.tipo === "michi") {
    const sello = muelle(frame, fps, 12, 8, 260);
    cuerpo = (
      <>
        <Img src={staticFile(`michi/${e.pose}.png`)} style={{ position: "absolute", height: 760, left: 200, top: 120 + Math.sin(frame / 13) * 8, transform: `scale(${s})`, transformOrigin: "50% 90%" }} />
        {e.sello && <div style={{ position: "absolute", left: 1000, top: 300, border: `12px solid ${ROJO}`, color: ROJO, borderRadius: 26, padding: "16px 46px", fontFamily: MONO, fontWeight: 700, fontSize: 110, letterSpacing: 8, transform: `rotate(-8deg) scale(${1.6 - 0.6 * sello})`, opacity: sello }}>{e.sello}</div>}
        {e.clave && <div style={{ position: "absolute", left: 960, top: 340, width: 820, fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 110, lineHeight: 1.02, color: TINTA, opacity: ent(frame, 6, 16) }}>{e.clave.split("*").map((p, k) => <span key={k} style={{ color: k % 2 ? ROJO : TINTA }}>{p}</span>)}</div>}
      </>
    );
  } else if (e.tipo === "lista") {
    cuerpo = (
      <div style={{ position: "absolute", left: 220, right: 220, top: 150 }}>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 96, color: TINTA, opacity: ent(frame, 0, 10) }}>{e.titulo}</div>
        {e.items.map((it, k) => {
          const d = 10 + k * Math.max(8, Math.floor((frames * 0.6) / e.items.length));
          return <div key={k} style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 26, opacity: ent(frame, d, d + 8), transform: `translateX(${(1 - ent(frame, d, d + 10)) * -60}px)` }}>
            <span style={{ width: 22, height: 22, borderRadius: 6, background: ROJO, flex: "none" }} />
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 54, color: TINTA }}>{it}</span>
          </div>;
        })}
      </div>
    );
  } else if (e.tipo === "resenas") {
    cuerpo = (
      <div style={{ position: "absolute", left: 160, right: 160, top: 110 }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: ROJO, textTransform: "uppercase" }}>{e.titulo} · resumen</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30, marginTop: 30 }}>
          {e.items.map((it, k) => {
            const d = 6 + k * 14;
            return <div key={k} style={{ background: PAPEL2, borderRadius: 26, padding: "30px 36px", boxShadow: "0 18px 40px rgba(27,42,74,0.14)", transform: `rotate(${k % 2 ? 1.5 : -1.5}deg) scale(${0.9 + 0.1 * ent(frame, d, d + 10)})`, opacity: ent(frame, d, d + 8) }}>
              <div style={{ fontSize: 40, color: "#F5A623", letterSpacing: 4 }}>{it.e}</div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 44, color: TINTA, marginTop: 10, lineHeight: 1.15 }}>{it.t}</div>
            </div>;
          })}
        </div>
      </div>
    );
  } else if (e.tipo === "antesdespues") {
    const d2 = Math.floor(frames * 0.35);
    const caja = (et: string, txt: string, malo: boolean, d: number) => (
      <div style={{ flex: 1, background: malo ? "#E9E2D3" : TINTA, color: malo ? "#8A8475" : PAPEL, borderRadius: 30, padding: "44px 46px", opacity: ent(frame, d, d + 10), transform: `translateY(${(1 - ent(frame, d, d + 12)) * 50}px)` }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 5, color: malo ? "#8A8475" : ROJO }}>{et}</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 74, lineHeight: 1.05, marginTop: 18, textDecoration: malo ? "line-through" : "none", textDecorationColor: ROJO }}>{txt}</div>
      </div>
    );
    cuerpo = (
      <div style={{ position: "absolute", left: 140, right: 140, top: 200, display: "flex", gap: 50, alignItems: "stretch" }}>
        {caja("ANTES", e.antes, true, 4)}
        <div style={{ alignSelf: "center", fontSize: 90, color: ROJO, opacity: ent(frame, d2 - 6, d2) }}>→</div>
        {caja("DESPUÉS", e.despues, false, d2)}
      </div>
    );
  } else if (e.tipo === "prompt") {
    const n = Math.floor(interpolate(frame, [8, Math.max(20, frames * 0.6)], [0, e.prompt.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    cuerpo = (
      <>
        <div style={{ position: "absolute", left: 200, top: 120, fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: ROJO, textTransform: "uppercase" }}>{e.paso}</div>
        <div style={{ position: "absolute", left: 200, right: 200, top: 190, background: "#111", borderRadius: 30, padding: "40px 50px", boxShadow: "0 30px 70px rgba(27,42,74,0.3)", opacity: ent(frame, 0, 8) }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 26 }}>{["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}</div>
          <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 40, lineHeight: 1.4, color: "#EDEDED", minHeight: 280 }}>
            <span style={{ color: "#DDFF3C" }}>› </span>{e.prompt.slice(0, n)}<span style={{ opacity: Math.floor(frame / 8) % 2 ? 1 : 0, color: "#DDFF3C" }}>▍</span>
          </div>
        </div>
      </>
    );
  } else if (e.tipo === "tabla") {
    cuerpo = (
      <div style={{ position: "absolute", left: 260, right: 260, top: 130 }}>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 88, color: TINTA, opacity: ent(frame, 0, 10) }}>{e.titulo}</div>
        <div style={{ marginTop: 30, background: PAPEL2, borderRadius: 26, overflow: "hidden", boxShadow: "0 18px 40px rgba(27,42,74,0.14)" }}>
          {e.filas.map(([a, b], k) => {
            const d = 8 + k * Math.max(10, Math.floor((frames * 0.55) / e.filas.length));
            const ult = k === e.filas.length - 1;
            return <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "26px 40px", borderTop: k ? "2px solid #E9E2D3" : "none", background: ult ? TINTA : "transparent", opacity: ent(frame, d, d + 8) }}>
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 44, color: ult ? PAPEL : TINTA }}>{a}</span>
              <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 46, color: ult ? "#DDFF3C" : ROJO }}>{b}</span>
            </div>;
          })}
        </div>
      </div>
    );
  }
  return (
    <AbsoluteFill>
      <Papel color={fondo} />
      {cuerpo}
      {e.tipo !== "capitulo" && <Subtitulos e={e} frames={frames} claro={claro} />}
      {e.tipo !== "capitulo" && <Golpes e={e as EscenaVuelo} />}
    </AbsoluteFill>
  );
};

export const VueloLargo: React.FC<VueloLargoProps> = ({ escenas, musica, musicaInicio }) => {
  const { fps } = useVideoConfig();
  const ev = escenas as EscenaVuelo[];
  const voces: [number, number][] = [];
  const golpesT: number[] = [];
  const tramos: [number, number, number][] = [];
  let d = 0;
  escenas.forEach((e, i) => {
    const du = Math.round(e.segundos * fps);
    (e.palabras || []).forEach((p) => voces.push([d + p.start * fps, d + p.end * fps]));
    if (e.tipo !== "capitulo" && !e.vis) momentosGolpe(e as EscenaVuelo).forEach((m) => golpesT.push(d + m.ini));
    tramos.push([d, d + du, e.tipo === "capitulo" ? (e.tension ?? 1.2) : tensionDe(e as EscenaVuelo, i, escenas.length)]);
    d += du;
  });
    let desde = 0;
  return (
    <AbsoluteFill style={{ background: PAPEL }}>
      {escenas.map((e, i) => {
        const dur = Math.round(e.segundos * fps);
        const nodo = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <Sequence from={-5} layout="none"><Escena e={e} frames={dur} /></Sequence>
            {e.voz && <Audio src={staticFile(e.voz)} />}
            <Audio src={staticFile("sfx/whoosh.wav")} volume={0.25} />
            {e.tipo !== "capitulo" && !e.vis && momentosGolpe(e as EscenaVuelo).map((m, k) => <Sequence key={k} from={Math.max(0, m.ini)}><Audio src={staticFile("sfx/click.wav")} volume={0.4} /><Audio src={staticFile("sfx/boom.wav")} volume={0.5} /></Sequence>)}
            {e.tipo === "capitulo" && <Sequence from={4}><Audio src={staticFile("sfx/boom.wav")} volume={0.6} /></Sequence>}
            {musica && e.tipo !== "capitulo" && tensionDe(e as EscenaVuelo, i, escenas.length) === 0 && <><Audio src={staticFile("sfx/latido.wav")} volume={0.3} /><Audio src={staticFile("sfx/dron.wav")} volume={0.15} /></>}
          </Sequence>
        );
        desde += dur;
        return nodo;
      })}
      {musica && <Audio src={staticFile(musica)} loop startFrom={Math.round((musicaInicio || 0) * fps)} volume={(f) => volumenMusica(f, voces, true, golpesT, tramos) * 0.4} />}
    </AbsoluteFill>
  );
  void ev;
};
