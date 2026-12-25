import "@fontsource/jetbrains-mono/500.css";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "./estilo";

/**
 * Formato "tutorial" (el de los vídeos con millones de vistas de @martivegara.yt):
 * fondo claro, etiqueta "// paso N", frase en serif, título grande con una palabra en rojo,
 * una tarjeta de interfaz animada y el Michi en la esquina señalándola.
 */
export type Tarjeta =
  | { tipo: "terminal"; lineas: string[] }
  | { tipo: "carpeta"; ruta: string; archivos: string[] };
export type Paso = {
  segundos: number;
  numero: number;
  etiqueta: string;
  frase: string;
  titulo: string;
  tituloRojo: string;
  tarjeta: Tarjeta;
  pose?: string;
};
export type TutorialProps = { pasos: Paso[] };

const MONO = "'JetBrains Mono', monospace";
const muelle = (f: number, fps: number, d = 0, damping = 13) => spring({ frame: f - d, fps, config: { damping, stiffness: 170 } });

const Ventana: React.FC<{ titulo: string; children: React.ReactNode; aparece: number }> = ({ titulo, children, aparece }) => (
  <div
    style={{
      position: "absolute",
      top: 700,
      left: 80,
      width: 920,
      borderRadius: 30,
      background: "white",
      border: `4px solid ${estilo.tinta}`,
      boxShadow: `14px 14px 0 ${estilo.tinta}`,
      overflow: "hidden",
      transform: `translateY(${(1 - aparece) * 260}px) rotate(${(1 - aparece) * 5}deg) scale(${0.85 + aparece * 0.15})`,
      opacity: Math.min(1, aparece * 1.5),
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "18px 24px", background: estilo.suave, borderBottom: `3px solid ${estilo.tinta}` }}>
      {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
        <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c, border: `2px solid ${estilo.tinta}` }} />
      ))}
      <div style={{ marginLeft: 16, fontFamily: MONO, fontSize: 28, color: estilo.tinta }}>{titulo}</div>
    </div>
    <div style={{ padding: 34, minHeight: 330 }}>{children}</div>
  </div>
);

const Terminal: React.FC<{ lineas: string[]; aparece: number }> = ({ lineas, aparece }) => {
  const frame = useCurrentFrame();
  const texto = lineas.join("\n");
  const n = Math.max(0, Math.floor((frame - 18) * 1.6));
  const visible = texto.slice(0, n);
  const cursor = Math.floor(frame / 8) % 2 === 0;
  return (
    <Ventana titulo="Terminal" aparece={aparece}>
      <pre style={{ margin: 0, fontFamily: MONO, fontSize: 38, lineHeight: 1.5, color: estilo.tinta, whiteSpace: "pre-wrap" }}>
        {visible.split("\n").map((l, i) => (
          <div key={i}>
            <span style={{ color: estilo.acento }}>{l.startsWith("$") ? "$" : ""}</span>
            {l.startsWith("$") ? l.slice(1) : l}
          </div>
        ))}
        <span style={{ opacity: cursor ? 1 : 0, background: estilo.tinta, color: estilo.tinta }}>_</span>
      </pre>
    </Ventana>
  );
};

const Carpeta: React.FC<{ ruta: string; archivos: string[]; aparece: number }> = ({ ruta, archivos, aparece }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Ventana titulo={ruta} aparece={aparece}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 34 }}>
        {archivos.map((a, i) => {
          const s = muelle(frame, fps, 22 + i * 7, 10);
          return (
            <div key={a} style={{ width: 250, textAlign: "center", transform: `translateY(${(1 - s) * -400}px) rotate(${(1 - s) * 25}deg)`, opacity: s }}>
              <svg width="150" height="118" viewBox="0 0 150 118">
                <path d="M6 20 Q6 8 18 8 H58 L72 22 H132 Q144 22 144 34 V104 Q144 112 136 112 H14 Q6 112 6 104 Z" fill="#7DB8F2" stroke={estilo.tinta} strokeWidth="5" />
                <path d="M6 40 H144" stroke={estilo.tinta} strokeWidth="4" />
              </svg>
              <div style={{ fontFamily: MONO, fontSize: 26, color: estilo.tinta, marginTop: 6 }}>{a}</div>
            </div>
          );
        })}
      </div>
    </Ventana>
  );
};

const PasoVista: React.FC<{ p: Paso }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = p.segundos * fps;
  const e1 = muelle(frame, fps, 0);
  const e2 = muelle(frame, fps, 5);
  const e3 = muelle(frame, fps, 9, 11);
  const tarjeta = muelle(frame, fps, 10, 15);
  const michi = muelle(frame, fps, 14, 9);
  const sale = interpolate(frame, [total - 6, total], [1, 0], { extrapolateLeft: "clamp" });
  // El Michi "habla": pequeño rebote y balanceo continuo.
  const habla = Math.sin(frame * 0.9) * 0.018;
  const balanceo = Math.sin(frame / 9) * 3;

  return (
    <AbsoluteFill style={{ opacity: sale }}>
      <div style={{ position: "absolute", top: 150, left: 80, fontFamily: MONO, fontSize: 32, color: estilo.tinta, opacity: 0.55 * e1 }}>
        {`// paso ${p.numero} · ${p.etiqueta}`}
      </div>
      <div style={{ position: "absolute", top: 205, left: 80, right: 80, fontFamily: estilo.serif, fontSize: 64, color: estilo.tinta, opacity: e2, transform: `translateY(${(1 - e2) * 30}px)` }}>
        {p.frase}
      </div>
      <div style={{ position: "absolute", top: 430, left: 80, fontFamily: MONO, fontSize: 28, color: estilo.tinta, opacity: 0.55 * e3 }}>
        {"// en tu ordenador"}
      </div>
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 80,
          right: 220,
          fontFamily: estilo.sans,
          fontWeight: 900,
          fontSize: 118,
          lineHeight: 0.95,
          letterSpacing: -3,
          textTransform: "uppercase",
          color: estilo.tinta,
          transform: `scale(${0.7 + e3 * 0.3})`,
          transformOrigin: "left center",
          opacity: e3,
        }}
      >
        {p.titulo} <span style={{ color: estilo.acento }}>{p.tituloRojo}</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 480,
          right: 80,
          width: 110,
          height: 130,
          borderRadius: 18,
          background: estilo.tinta,
          color: "white",
          fontFamily: estilo.sans,
          fontWeight: 900,
          fontSize: 80,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${e3}) rotate(${(1 - e3) * 30}deg)`,
        }}
      >
        {p.numero}
      </div>

      {p.tarjeta.tipo === "terminal" ? (
        <Terminal lineas={p.tarjeta.lineas} aparece={tarjeta} />
      ) : (
        <Carpeta ruta={p.tarjeta.ruta} archivos={p.tarjeta.archivos} aparece={tarjeta} />
      )}

      <Img
        src={staticFile(`michi/${p.pose ?? "senalando"}.png`)}
        style={{
          position: "absolute",
          width: 640,
          right: -60,
          bottom: -40,
          transform: `translateY(${(1 - michi) * 500}px) rotate(${balanceo}deg) scale(${1 + habla})`,
          transformOrigin: "bottom center",
        }}
      />
    </AbsoluteFill>
  );
};

export const Tutorial: React.FC<TutorialProps> = ({ pasos }) => {
  const { fps } = useVideoConfig();
  let desde = 0;
  return (
    <AbsoluteFill style={{ background: "#ECEAE4" }}>
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(20,20,20,0.13) 1.6px, transparent 1.6px)",
          backgroundSize: "26px 26px",
          maskImage: "radial-gradient(ellipse at center, transparent 30%, black 95%)",
        }}
      />
      {pasos.map((p, i) => {
        const dur = Math.round(p.segundos * fps);
        const s = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <PasoVista p={p} />
          </Sequence>
        );
        desde += dur;
        return s;
      })}
      <div style={{ position: "absolute", top: 70, left: 80, fontFamily: estilo.sans, fontWeight: 800, fontSize: 30, color: estilo.tinta, opacity: 0.5 }}>
        @elmichipiloto
      </div>
    </AbsoluteFill>
  );
};
