import "@fontsource/oswald/700.css";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "./estilo";

/**
 * Serie «Webs / Apps escondidas que deberías conocer» (formato de @setups_ai y @elmikegg.oficial):
 * 1,5 s de sello de la serie con el Michi, la web o app real a pantalla completa y «Comenta WEB».
 * En los textos, *así* marca la palabra resaltada.
 */
type Palabra = { start: number; end: number };
type Base = { segundos: number; texto: string; voz?: string; palabras?: Palabra[] };
export type EscenaEsc =
  | (Base & { tipo: "intro"; img?: string })
  | (Base & { tipo: "toma"; img: string; mov?: "zoom" | "subir" | "alejar"; toque?: { x: number; y: number } })
  | (Base & { tipo: "cierre"; palabra: string; img: string });

export type EscondidaProps = { serie: "WEBS" | "APPS"; parte: number; nombre: string; url: string; escenas: EscenaEsc[]; musica?: string };

const COND = "Oswald, 'Arial Narrow', sans-serif";
const ROJO = estilo.acento;
const TINTA = estilo.tinta;
const suave = Easing.bezier(0.22, 1, 0.36, 1);
/** Contorno grueso hecho con sombras (se lee sobre cualquier fondo). */
const CONTORNO = [...Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return `${(Math.cos(a) * 8).toFixed(1)}px ${(Math.sin(a) * 8).toFixed(1)}px 0 ${TINTA}`;
}), "0 14px 24px rgba(0,0,0,0.5)"].join(", ");
const muelle = (f: number, fps: number, d = 0, damping = 12, stiffness = 180) => spring({ frame: f - d, fps, config: { damping, stiffness } });

// ---------- subtítulos (blancos con contorno, para ir encima de la pantalla real) ----------

const Subtitulos: React.FC<{ texto: string; frames: number; tiempos?: Palabra[]; oscuro?: boolean }> = ({ texto, frames, tiempos, oscuro }) => {
  const frame = useCurrentFrame();
  const palabras = texto.split(" ");
  const grupos: { palabras: string[]; desde: number }[] = [];
  let actual: string[] = [];
  let desde = 0;
  palabras.forEach((w, i) => {
    const largo = [...actual, w].join(" ").replace(/\*/g, "").length;
    if (actual.length && (actual.length >= 3 || largo > 14)) {
      grupos.push({ palabras: actual, desde });
      actual = [];
      desde = i;
    }
    actual.push(w);
  });
  if (actual.length) grupos.push({ palabras: actual, desde });
  const letras = palabras.map((w) => w.replace(/\*/g, "").length + 3);
  const total = letras.reduce((a, b) => a + b, 0);
  const inicio: number[] = [];
  let acc = 0;
  for (const l of letras) {
    inicio.push(3 + (acc / total) * (frames - 8));
    acc += l;
  }
  if (tiempos && tiempos.length === palabras.length) tiempos.forEach((t, i) => (inicio[i] = t.start * 30));
  const g = Math.max(0, grupos.findIndex((gr, k) => k === grupos.length - 1 || frame < inicio[grupos[k + 1].desde]));
  const gr = grupos[g];
  return (
    <div style={{ position: "absolute", top: 1240, left: 0, right: 0, textAlign: "center", whiteSpace: "nowrap" }}>
      {gr.palabras.map((w, j) => {
        const i = gr.desde + j;
        const p = interpolate(frame, [inicio[i] - 2, inicio[i] + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
        const marca = w.includes("*");
        return (
          <span
            key={`${g}-${j}`}
            style={{
              display: "inline-block",
              margin: "0 16px",
              fontFamily: COND,
              fontSize: 112,
              lineHeight: 1.1,
              textTransform: "uppercase",
              color: marca ? "#FFE14D" : oscuro ? TINTA : "white",
              textShadow: oscuro ? undefined : CONTORNO,
              opacity: p,
              transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + p * 0.15})`,
            }}
          >
            {w.replace(/\*/g, "")}
          </span>
        );
      })}
    </div>
  );
};

// ---------- escenas ----------

const Intro: React.FC<{ serie: string; parte: number; img?: string }> = ({ serie, parte, img }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t1 = muelle(frame, fps, 0, 10, 220);
  const t2 = muelle(frame, fps, 4, 10, 220);
  const pill = muelle(frame, fps, 9, 9, 260);
  const michi = muelle(frame, fps, 2, 9, 200);
  if (img) {
    // Gancho: la web real a pantalla completa con un golpe de zoom y un temblor corto, el Michi asomando.
    const golpe = interpolate(frame, [0, 7], [1.35, 1.08], { extrapolateRight: "clamp", easing: suave });
    const lento = interpolate(frame, [7, 150], [0, 0.06], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const temblor = frame < 10 ? Math.sin(frame * 2.7) * (10 - frame) * 1.6 : 0;
    const flash = interpolate(frame, [0, 5], [0.75, 0], { extrapolateRight: "clamp" });
    return (
      <AbsoluteFill style={{ background: "#111", overflow: "hidden" }}>
        <Img src={staticFile(img)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", transform: `translate(${temblor}px, ${temblor * 0.6}px) scale(${golpe + lento})` }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.05) 30%, rgba(0,0,0,0.6) 75%)" }} />
        <AbsoluteFill style={{ background: "white", opacity: flash }} />
        <div style={{ position: "absolute", top: 1560, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ display: "inline-block", fontFamily: COND, fontSize: 54, color: "white", background: ROJO, borderRadius: 50, padding: "6px 36px", transform: `scale(${pill}) rotate(-2deg)` }}>
            {serie} ESCONDIDAS · PARTE {parte}
          </span>
        </div>
        <Img src={staticFile("michi/sorprendido.png")} style={{ position: "absolute", width: 430, right: -40, bottom: -60, transform: `translateY(${(1 - michi) * 500}px) rotate(-8deg)` }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: estilo.fondo }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(20,20,20,0.12) 1.5px, transparent 1.5px)", backgroundSize: "24px 24px", opacity: 0.6 }} />
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", fontFamily: COND, color: TINTA, lineHeight: 0.95 }}>
        <div style={{ fontSize: 190, transform: `scale(${t1})` }}>{serie}</div>
        <div style={{ fontSize: 150, color: ROJO, transform: `scale(${t2})` }}>ESCONDIDAS</div>
        <div style={{ fontFamily: estilo.serif, fontStyle: "italic", fontSize: 64, marginTop: 30, opacity: t2 }}>que deberías conocer</div>
        <div style={{ display: "inline-block", marginTop: 40, fontSize: 64, color: "white", background: TINTA, borderRadius: 50, padding: "6px 44px", transform: `scale(${pill}) rotate(-3deg)` }}>PARTE {parte}</div>
      </div>
      <Img src={staticFile("michi/sorprendido.png")} style={{ position: "absolute", width: 620, left: 230, bottom: -80, transform: `translateY(${(1 - michi) * 600}px)` }} />
    </AbsoluteFill>
  );
};

const Toma: React.FC<{ e: Extract<EscenaEsc, { tipo: "toma" }>; frames: number; url: string }> = ({ e, frames, url }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(frame, [0, frames], [0, 1], { extrapolateRight: "clamp" });
  const mov = e.mov ?? "zoom";
  const escala = mov === "alejar" ? 1.18 - t * 0.12 : mov === "zoom" ? 1.04 + t * 0.12 : 1.06;
  const y = mov === "subir" ? -t * 120 : 0;
  const entra = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp", easing: suave });
  const toque = e.toque ? interpolate(frame, [frames * 0.35, frames * 0.35 + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const etiqueta = muelle(frame, fps, 3, 12, 200);
  return (
    <AbsoluteFill style={{ background: "#111", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateY(${(1 - entra) * 300 + y}px) scale(${escala})`, opacity: entra }}>
        <Img src={staticFile(e.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        {e.toque && toque > 0 && toque < 1 && (
          <div
            style={{
              position: "absolute",
              left: `${e.toque.x * 100}%`,
              top: `${e.toque.y * 100}%`,
              width: 160,
              height: 160,
              marginLeft: -80,
              marginTop: -80,
              borderRadius: 80,
              border: "8px solid white",
              background: "rgba(255,255,255,0.25)",
              transform: `scale(${0.3 + toque * 1.2})`,
              opacity: 1 - toque,
            }}
          />
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
      <div
        style={{
          position: "absolute",
          top: 120,
          left: "50%",
          transform: `translateX(-50%) scale(${etiqueta})`,
          background: "white",
          color: TINTA,
          fontFamily: estilo.sans,
          fontWeight: 800,
          fontSize: 44,
          padding: "14px 34px",
          borderRadius: 60,
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
          whiteSpace: "nowrap",
        }}
      >
        🔗 {url}
      </div>
    </AbsoluteFill>
  );
};

const Cierre: React.FC<{ e: Extract<EscenaEsc, { tipo: "cierre" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 3, 8, 240);
  const michi = muelle(frame, fps, 0, 10, 200);
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Img src={staticFile(e.img)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(18px) brightness(0.55)", transform: "scale(1.1)" }} />
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontFamily: COND, fontSize: 120, color: "white" }}>COMENTA</div>
        <div style={{ display: "inline-block", fontFamily: COND, fontSize: 250, color: "white", background: ROJO, borderRadius: 30, padding: "0 60px", transform: `rotate(-4deg) scale(${s})`, boxShadow: `14px 14px 0 ${TINTA}` }}>{e.palabra}</div>
        <div style={{ fontFamily: estilo.serif, fontStyle: "italic", fontSize: 58, color: "white", marginTop: 40 }}>y te mando el link</div>
      </div>
      <Img src={staticFile("michi/guino.png")} style={{ position: "absolute", width: 560, left: 260, bottom: -100, transform: `translateY(${(1 - michi) * 500}px)` }} />
    </AbsoluteFill>
  );
};

export const Escondida: React.FC<EscondidaProps> = ({ serie, parte, url, escenas, musica }) => {
  const { fps } = useVideoConfig();
  let desde = 0;
  const hayVoz = escenas.some((e) => e.voz);
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      {escenas.map((e, i) => {
        const dur = Math.round(e.segundos * fps);
        const nodo = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            {e.tipo === "intro" && <Intro serie={serie} parte={parte} img={e.img} />}
            {e.tipo === "toma" && <Toma e={e} frames={dur} url={url} />}
            {e.tipo === "cierre" && <Cierre e={e} />}
            {e.tipo !== "cierre" && <Subtitulos texto={e.texto} frames={dur} tiempos={e.palabras} oscuro={e.tipo === "intro" && !e.img} />}
            {e.tipo === "cierre" && (
              <div style={{ position: "absolute", top: 1120, left: 0, right: 0 }}>
                <Subtitulos texto={e.texto} frames={dur} tiempos={e.palabras} />
              </div>
            )}
            {e.voz && <Audio src={staticFile(e.voz)} />}
            {e.tipo === "intro" && (
              <>
                <Audio src={staticFile("sfx/whoosh.wav")} volume={0.5} />
                <Sequence from={9}>
                  <Audio src={staticFile("sfx/golpe.wav")} volume={0.6} />
                </Sequence>
              </>
            )}
            {e.tipo === "toma" && <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />}
            {e.tipo === "toma" && e.toque && (
              <Sequence from={Math.round(dur * 0.35)}>
                <Audio src={staticFile("sfx/click.wav")} volume={0.6} />
              </Sequence>
            )}
            {e.tipo === "cierre" && (
              <Sequence from={3}>
                <Audio src={staticFile("sfx/ding.wav")} volume={0.45} />
              </Sequence>
            )}
          </Sequence>
        );
        desde += dur;
        return nodo;
      })}
      {musica && <Audio src={staticFile(musica)} loop volume={hayVoz ? 0.16 : 0.35} />}
    </AbsoluteFill>
  );
};
