import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "../estilo";
import type { Escena, Guion, Palabra } from "../types";
import { ClipFondo } from "./ClipFondo";
import { MichiSVG } from "./MichiSVG";
import { Pantalla } from "./Pantalla";

const muelle = (frame: number, fps: number, retraso = 0, damping = 14) =>
  spring({ frame: frame - retraso, fps, config: { damping, stiffness: 170 } });

type Comun = { escena: Escena; palabras: Palabra[]; inicio: number; frames: number };

/** Entrada de cada escena: sube, crece y se enfoca. */
const Entrada: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = muelle(frame, fps, 0, 18);
  return (
    <AbsoluteFill
      style={{
        transform: `translateY(${(1 - p) * 120}px) scale(${0.94 + p * 0.06})`,
        filter: `blur(${(1 - p) * 12}px)`,
        opacity: Math.min(1, p * 1.6),
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Título palabra a palabra, primera línea regular y segunda en negrita (como Loucash). */
const Titulo: React.FC<{ linea1: string; linea2: string; size: number }> = ({ linea1, linea2, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palabras = [
    ...linea1.split(" ").map((w) => ({ w, bold: false })),
    { w: "\n", bold: false },
    ...linea2.split(" ").map((w) => ({ w, bold: true })),
  ];
  let i = 0;
  return (
    <div style={{ fontSize: size, lineHeight: 1.04, fontFamily: estilo.serif, color: estilo.tinta }}>
      {palabras.map((p, k) => {
        if (p.w === "\n") return <br key={k} />;
        const s = muelle(frame, fps, 2 + i++ * 3, 11);
        return (
          <span
            key={k}
            style={{
              display: "inline-block",
              marginRight: size * 0.22,
              fontWeight: p.bold ? 700 : 400,
              transform: `translateY(${(1 - s) * 60}px) rotate(${(1 - s) * -6}deg)`,
              opacity: s,
            }}
          >
            {p.w}
          </span>
        );
      })}
    </div>
  );
};

/** Fondo de la escena: clip de IA si existe; si no, el Michi animado en código. */
const Fondo: React.FC<Comun & { michi: React.CSSProperties; tam: number }> = ({ escena, palabras, inicio, frames, michi, tam }) =>
  escena.video ? (
    <ClipFondo src={escena.video} duracionClip={escena.videoDuracion} framesEscena={frames} />
  ) : (
    <MichiSVG pose={escena.pose} palabras={palabras} inicio={inicio} size={tam} style={michi} />
  );

export const Gancho: React.FC<{ guion: Guion } & Comun> = ({ guion, ...c }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const banda = muelle(frame, fps, 0, 20);
  const conClip = Boolean(c.escena.video);
  return (
    <AbsoluteFill>
      {conClip ? <Fondo {...c} michi={{}} tam={0} /> : null}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "130px 70px 60px",
          background: conClip ? estilo.fondo : "transparent",
          borderBottom: conClip ? `6px solid ${estilo.tinta}` : "none",
          transform: `translateY(${(1 - banda) * -400}px)`,
        }}
      >
        <Titulo linea1={guion.portada.linea1} linea2={guion.portada.linea2} size={104} />
      </div>
      {!conClip && guion.portada.imagen ? (
        <Img
          src={staticFile(guion.portada.imagen)}
          style={{
            position: "absolute",
            top: 520,
            left: 60,
            width: 820,
            height: 820,
            objectFit: "contain",
            mixBlendMode: "multiply",
            transform: `scale(${0.9 + frame * 0.0006})`,
          }}
        />
      ) : null}
      {!conClip ? <Fondo {...c} michi={{ right: 20, top: 1000 }} tam={430} /> : null}
    </AbsoluteFill>
  );
};

export const Punto: React.FC<Comun> = (c) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = muelle(frame, fps, 0, 8);
  const tit = muelle(frame, fps, 5, 14);
  const conClip = Boolean(c.escena.video);
  // Con clip: la tarjeta de la herramienta aparece, se queda y se retira para dejar ver al Michi.
  const sale = conClip ? interpolate(frame, [c.frames - 18, c.frames - 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill>
      {conClip ? <Fondo {...c} michi={{}} tam={0} /> : null}
      <Entrada>
        <div
          style={{
            position: "absolute",
            top: 110,
            left: 60,
            right: 60,
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: conClip ? "22px 30px" : 0,
            background: conClip ? estilo.fondo : "transparent",
            border: conClip ? `5px solid ${estilo.tinta}` : "none",
            borderRadius: 30,
            boxShadow: conClip ? `12px 12px 0 ${estilo.tinta}` : "none",
          }}
        >
          <div
            style={{
              width: 150,
              height: 150,
              borderRadius: 999,
              background: estilo.acento,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: estilo.serif,
              fontWeight: 700,
              fontSize: 104,
              transform: `scale(${n}) rotate(${(1 - n) * -90}deg)`,
              flexShrink: 0,
            }}
          >
            {c.escena.numero}
          </div>
          <span
            style={{
              fontFamily: estilo.serif,
              fontWeight: 700,
              fontSize: 76,
              lineHeight: 1,
              color: estilo.tinta,
              opacity: tit,
              transform: `translateX(${(1 - tit) * 60}px)`,
            }}
          >
            {c.escena.titulo}
          </span>
        </div>
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${sale * 1400}px) rotate(${sale * 8}deg)` }}>
          <Pantalla ruta={c.escena.pantalla} titulo={c.escena.titulo} compacta={conClip} />
        </div>
        {!conClip ? <Fondo {...c} michi={{ left: 30, top: 1120 }} tam={360} /> : null}
      </Entrada>
    </AbsoluteFill>
  );
};

export const Cierre: React.FC<{ guion: Guion } & Comun> = ({ guion, ...c }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = muelle(frame, fps, 8, 9);
  const pulso = 1 + Math.sin((frame / fps) * Math.PI * 3) * 0.04;
  const flecha = Math.abs(Math.sin((frame / fps) * Math.PI * 2.5)) * 26;
  const conClip = Boolean(c.escena.video);
  return (
    <AbsoluteFill>
      {conClip ? <Fondo {...c} michi={{}} tam={0} /> : null}
      <Entrada>
        {!conClip ? <Fondo {...c} michi={{ left: 240, top: 220 }} tam={600} /> : null}
        <div
          style={{
            position: "absolute",
            top: conClip ? 150 : 1060,
            left: 90,
            right: 90,
            textAlign: "center",
            fontFamily: estilo.serif,
            lineHeight: 1,
            color: estilo.tinta,
            opacity: p,
            padding: conClip ? "40px 20px" : 0,
            background: conClip ? estilo.fondo : "transparent",
            border: conClip ? `5px solid ${estilo.tinta}` : "none",
            borderRadius: 34,
            boxShadow: conClip ? `12px 12px 0 ${estilo.tinta}` : "none",
            transform: `scale(${(0.7 + p * 0.3) * pulso})`,
          }}
        >
          <div style={{ fontSize: 90, fontWeight: 400 }}>Comenta</div>
          <div
            style={{
              display: "inline-block",
              marginTop: 16,
              padding: "8px 36px",
              background: estilo.acento,
              color: "#fff",
              fontSize: 124,
              fontWeight: 700,
              borderRadius: 22,
              transform: "rotate(-2deg)",
            }}
          >
            {guion.palabraClave}
          </div>
          <div style={{ fontSize: 84, marginTop: 6, transform: `translateY(${flecha}px)`, color: estilo.acento }}>↓</div>
        </div>
      </Entrada>
    </AbsoluteFill>
  );
};
