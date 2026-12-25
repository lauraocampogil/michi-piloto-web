import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/fraunces/900-italic.css";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Serie «Psicología que nadie te enseña» — estilo minimalista (fondo hueso, un acento morado,
 * una frase corta en el centro que aparece palabra a palabra, el Michi como protagonista
 * y una metáfora visual por vídeo).
 */
type Palabra = { start: number; end: number };
type Base = { segundos: number; texto: string; clave?: string; voz?: string; palabras?: Palabra[] };
export type EscenaMente =
  | (Base & { tipo: "michi"; pose?: string })
  | (Base & { tipo: "frase"; fondo?: "claro" | "morado" })
  | (Base & { tipo: "grande"; palabra: string; arriba?: string })
  | (Base & { tipo: "balanza"; inclina: number; regalo?: boolean })
  | (Base & { tipo: "multitud"; destaca?: boolean })
  | (Base & { tipo: "dato"; numero: number; sufijo?: string; prefijo?: string; etiqueta: string })
  | (Base & { tipo: "pildoras"; items: string[] })
  | (Base & { tipo: "pregunta"; burbuja: string });

export type MenteProps = { serie: string; parte: number; escenas: EscenaMente[]; musica?: string };

const HUESO = "#F3F2EF";
const TINTA = "#151515";
const MORADO = "#2A0D8F";
const GRIS = ["#C9C6D1", "#A9A5B4", "#8D899A", "#D8D5DE"];
const SANS = "Inter, Helvetica, Arial, sans-serif";
const SERIF = "Fraunces, Georgia, serif";
const suave = Easing.bezier(0.22, 1, 0.36, 1);
const ent = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
const muelle = (f: number, fps: number, d = 0, damping = 14, stiffness = 160) => spring({ frame: f - d, fps, config: { damping, stiffness } });
const norm = (w: string) => w.toLowerCase().replace(/[^a-záéíóúñü0-9%]/gi, "");

// ---------- frase central, palabra a palabra ----------

const Frase: React.FC<{ e: EscenaMente; frames: number; top: number; color?: string }> = ({ e, frames, top, color = TINTA }) => {
  const frame = useCurrentFrame();
  const clave = (e.clave ?? "").trim();
  if (!clave) return null;
  const pc = clave.split(" ");
  const pt = e.texto.split(" ").map(norm);
  // Si la frase clave sale dentro del texto hablado, cada palabra entra cuando la dice la voz.
  let ini = -1;
  for (let i = 0; i + pc.length <= pt.length; i++) if (pc.every((w, j) => norm(w) === pt[i + j])) { ini = i; break; }
  const tiempos = pc.map((_, j) => {
    if (e.palabras && ini >= 0 && e.palabras[ini + j]) return e.palabras[ini + j].start * 30;
    return 4 + (j / Math.max(1, pc.length)) * Math.min(frames * 0.55, pc.length * 9);
  });
  return (
    <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", fontFamily: SANS, fontWeight: 600, fontSize: 58, lineHeight: 1.2, color, letterSpacing: -0.5 }}>
      {pc.map((w, j) => {
        const p = ent(frame, tiempos[j] - 1, tiempos[j] + 7);
        const marca = w.includes("*");
        return (
          <span key={j} style={{ display: "inline-block", marginRight: 16, opacity: p, transform: `translateY(${(1 - p) * 18}px)`, filter: `blur(${(1 - p) * 6}px)`, color: marca ? MORADO : undefined, fontFamily: marca ? SERIF : undefined, fontStyle: marca ? "italic" : undefined, fontWeight: marca ? 900 : undefined }}>
            {w.replace(/\*/g, "")}
          </span>
        );
      })}
    </div>
  );
};

// ---------- piezas ----------

const Suelo: React.FC = () => <div style={{ position: "absolute", left: 0, right: 0, top: 1230, height: 690, background: "linear-gradient(180deg, #E9E7E3, #F3F2EF 60%)" }} />;

const Michi: React.FC<{ pose?: string; ancho: number; x: number; y: number; d?: number }> = ({ pose = "sorprendido", ancho, x, y, d = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, d, 11, 170);
  const flota = Math.sin(frame / 14) * 6;
  return (
    <>
      <div style={{ position: "absolute", left: x - ancho * 0.32, top: y + ancho * 0.47, width: ancho * 0.64, height: ancho * 0.09, borderRadius: "50%", background: "rgba(0,0,0,0.14)", filter: "blur(10px)", transform: `scale(${s})` }} />
      <Img src={staticFile(`michi/${pose}.png`)} style={{ position: "absolute", width: ancho, left: x - ancho / 2, top: y - ancho / 2 + flota, transform: `scale(${s})`, transformOrigin: "50% 90%" }} />
    </>
  );
};

const Balanza: React.FC<{ inclina: number; regalo?: boolean; frames: number }> = ({ inclina, regalo, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = regalo ? muelle(frame, fps, frames * 0.35, 9, 120) : muelle(frame, fps, 4, 9, 120);
  const ang = interpolate(t, [0, 1], [0, inclina * 16]);
  const caja = ent(frame, frames * 0.15, frames * 0.35);
  const brazo = 300;
  const dy = Math.sin((ang * Math.PI) / 180) * brazo;
  const plato = (lado: -1 | 1, carga: boolean) => (
    <div style={{ position: "absolute", left: 540 + lado * brazo - 110, top: 820 + lado * dy, width: 220 }}>
      <div style={{ margin: "0 auto", width: 3, height: 120, background: TINTA }} />
      <div style={{ width: 220, height: 22, borderRadius: "0 0 110px 110px", background: TINTA }} />
      {carga && (
        <div style={{ position: "absolute", left: 60, top: 36 - 100 * (1 - caja), width: 100, height: 84, opacity: caja }}>
          <div style={{ position: "absolute", inset: 0, background: MORADO, borderRadius: 10 }} />
          <div style={{ position: "absolute", left: 44, top: 0, width: 12, height: 84, background: "#F3F2EF" }} />
          <div style={{ position: "absolute", left: 0, top: 30, width: 100, height: 12, background: "#F3F2EF" }} />
        </div>
      )}
    </div>
  );
  return (
    <>
      <div style={{ position: "absolute", left: 534, top: 820, width: 12, height: 420, background: TINTA, borderRadius: 6 }} />
      <div style={{ position: "absolute", left: 440, top: 1230, width: 200, height: 16, background: TINTA, borderRadius: 8 }} />
      <div style={{ position: "absolute", left: 540 - brazo, top: 812, width: brazo * 2, height: 14, background: TINTA, borderRadius: 7, transform: `rotate(${ang}deg)` }} />
      <div style={{ position: "absolute", left: 522, top: 800, width: 36, height: 36, borderRadius: "50%", background: MORADO }} />
      {plato(-1, false)}
      {plato(1, !!regalo || inclina > 0)}
    </>
  );
};

const Multitud: React.FC<{ destaca?: boolean }> = ({ destaca }) => {
  const frame = useCurrentFrame();
  const puntos = Array.from({ length: 46 }, (_, i) => {
    const r = Math.sin(i * 12.9898) * 43758.5453;
    const a = r - Math.floor(r);
    const r2 = Math.sin(i * 78.233) * 12345.678;
    const b = r2 - Math.floor(r2);
    return { x: 90 + a * 900, y: 760 + b * 640, s: 70 + ((i * 37) % 60), c: GRIS[i % 4], d: (i % 12) * 1.5 };
  }).filter((p) => !destaca || Math.hypot(p.x - 540, p.y - 1080) > 190);
  return (
    <>
      {puntos.map((p, i) => {
        const t = ent(frame, p.d, p.d + 12);
        return <div key={i} style={{ position: "absolute", left: p.x - p.s / 2, top: p.y - p.s / 2 + Math.sin(frame / 18 + i) * 4, width: p.s, height: p.s, borderRadius: "50%", background: p.c, opacity: t, transform: `scale(${t})` }} />;
      })}
      {destaca && <div style={{ position: "absolute", left: 470, top: 1010, width: 140, height: 140, borderRadius: "50%", border: `6px solid ${MORADO}`, transform: `scale(${ent(frame, 14, 26)})` }} />}
    </>
  );
};

const Dato: React.FC<{ numero: number; sufijo?: string; prefijo?: string; etiqueta: string; frames: number }> = ({ numero, sufijo = "", prefijo = "", etiqueta, frames }) => {
  const frame = useCurrentFrame();
  const t = ent(frame, 4, Math.min(frames * 0.6, 40));
  return (
    <div style={{ position: "absolute", top: 760, left: 0, right: 0, textAlign: "center" }}>
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: 300, color: MORADO, lineHeight: 1 }}>
        {prefijo}
        {(numero * t).toFixed(numero % 1 ? 1 : 0)}
        {sufijo}
      </div>
      <div style={{ marginTop: 30, fontFamily: SANS, fontWeight: 600, fontSize: 52, color: TINTA, opacity: ent(frame, 10, 22) }}>{etiqueta}</div>
    </div>
  );
};

const Pildoras: React.FC<{ items: string[] }> = ({ items }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 700, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
      {items.map((it, i) => {
        const t = ent(frame, 4 + i * 10, 16 + i * 10);
        const op = it === "+" || it === "=";
        const fuerte = i === 0 || i === items.length - 1;
        return op ? (
          <div key={i} style={{ fontFamily: SANS, fontWeight: 500, fontSize: 60, color: "#9A97A3", opacity: t }}>{it}</div>
        ) : (
          <div key={i} style={{ fontFamily: SANS, fontWeight: 700, fontSize: 50, letterSpacing: 1, padding: "18px 46px", borderRadius: 14, background: fuerte ? MORADO : "white", color: fuerte ? "white" : TINTA, boxShadow: "0 10px 30px rgba(20,10,60,0.12)", opacity: t, transform: `translateY(${(1 - t) * 30}px)` }}>
            {it.toUpperCase()}
          </div>
        );
      })}
    </div>
  );
};

// ---------- escena ----------

const Escena: React.FC<{ e: EscenaMente; frames: number }> = ({ e, frames }) => {
  const frame = useCurrentFrame();
  const entra = ent(frame, 0, 10);
  const deriva = interpolate(frame, [0, frames], [1.04, 1], { extrapolateRight: "clamp" });
  const fondo = e.tipo === "frase" && e.fondo === "morado" ? MORADO : HUESO;
  let visual: React.ReactNode = null;
  let topFrase = 560;
  if (e.tipo === "michi") {
    visual = (<><Suelo /><Michi pose={e.pose} ancho={760} x={540} y={1180} /></>);
    topFrase = 500;
  } else if (e.tipo === "frase") {
    topFrase = 880;
  } else if (e.tipo === "grande") {
    visual = (
      <div style={{ position: "absolute", top: 780, left: 0, right: 0, textAlign: "center" }}>
        {e.arriba && <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 46, color: TINTA, opacity: ent(frame, 2, 12) }}>{e.arriba}</div>}
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 900, fontSize: Math.min(210, 1000 / (Math.max(...e.palabra.split(" ").map((w) => w.length)) * 0.56)), lineHeight: 1, color: TINTA, transform: `scale(${0.8 + 0.2 * ent(frame, 4, 16)})`, opacity: ent(frame, 4, 12) }}>{e.palabra}</div>
      </div>
    );
    topFrase = 1300;
  } else if (e.tipo === "balanza") {
    visual = (<><Suelo /><Balanza inclina={e.inclina} regalo={e.regalo} frames={frames} /><Michi ancho={300} x={190} y={1290} d={2} /></>);
    topFrase = 420;
  } else if (e.tipo === "multitud") {
    visual = (<><Multitud destaca={e.destaca} />{e.destaca && <Michi ancho={170} x={540} y={1070} d={16} />}</>);
    topFrase = 480;
  } else if (e.tipo === "dato") {
    visual = <Dato numero={e.numero} sufijo={e.sufijo} prefijo={e.prefijo} etiqueta={e.etiqueta} frames={frames} />;
    topFrase = 1360;
  } else if (e.tipo === "pildoras") {
    visual = <Pildoras items={e.items} />;
    topFrase = 480;
  } else if (e.tipo === "pregunta") {
    const b = ent(frame, frames * 0.3, frames * 0.3 + 10);
    visual = (
      <>
        <Suelo />
        <Michi pose="senalando" ancho={560} x={540} y={1260} />
        <div style={{ position: "absolute", left: 600, top: 760, padding: "22px 34px", borderRadius: 26, background: MORADO, color: "white", fontFamily: SANS, fontWeight: 700, fontSize: 64, transform: `scale(${b})`, transformOrigin: "0% 100%" }}>{e.burbuja}</div>
      </>
    );
    topFrase = 480;
  }
  return (
    <AbsoluteFill style={{ background: fondo, opacity: entra }}>
      <AbsoluteFill style={{ transform: `scale(${deriva})` }}>{visual}</AbsoluteFill>
      <Frase e={e} frames={frames} top={topFrase} color={fondo === MORADO ? "white" : TINTA} />
    </AbsoluteFill>
  );
};

export const Mente: React.FC<MenteProps> = ({ escenas, musica }) => {
  const { fps } = useVideoConfig();
  let desde = 0;
  const hayVoz = escenas.some((e) => e.voz);
  return (
    <AbsoluteFill style={{ background: HUESO }}>
      {escenas.map((e, i) => {
        const dur = Math.round(e.segundos * fps);
        const nodo = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <Escena e={e} frames={dur} />
            {e.voz && <Audio src={staticFile(e.voz)} />}
            {(e.tipo === "grande" || e.tipo === "dato") && <Audio src={staticFile("sfx/pop.wav")} volume={0.35} />}
          </Sequence>
        );
        desde += dur;
        return nodo;
      })}
      {musica && <Audio src={staticFile(musica)} loop volume={hayVoz ? 0.18 : 0.4} />}
    </AbsoluteFill>
  );
};
