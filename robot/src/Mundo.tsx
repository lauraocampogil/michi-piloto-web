import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "./estilo";

/**
 * Formato "mundo" (el de los outliers de cardinal.io): una ilustración grande del Michi
 * y la cámara viaja por ella. Cada plano: imagen, movimiento de cámara y título.
 */
export type Camara = { x: number; y: number; zoom: number }; // x, y: punto de la imagen (0-1) que queda en el centro
export type Plano = {
  imagen: string;
  segundos: number;
  numero?: number;
  titulo: string;
  titulo2?: string;
  subtitulo?: string;
  desde: Camara;
  hasta: Camara;
};
export type MundoProps = { planos: Plano[]; voz?: string };

const ANCHO = 1080;
const ALTO = 1920;

const PlanoVista: React.FC<{ p: Plano }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = p.segundos * fps;
  const t = interpolate(frame, [0, total], [0, 1], { extrapolateRight: "clamp", easing: Easing.bezier(0.45, 0, 0.25, 1) });
  const cam = {
    x: p.desde.x + (p.hasta.x - p.desde.x) * t,
    y: p.desde.y + (p.hasta.y - p.desde.y) * t,
    zoom: p.desde.zoom + (p.hasta.zoom - p.desde.zoom) * t,
  };
  // La imagen ocupa el ancho del vídeo con zoom 1; la cámara centra el punto (x, y).
  const w = ANCHO * cam.zoom;
  const h = (w * 16) / 9;
  const left = ANCHO / 2 - cam.x * w;
  const top = ALTO / 2 - cam.y * h;
  const flota = Math.sin((frame / fps) * Math.PI * 0.9) * 10;

  const entra = spring({ frame: frame - 4, fps, config: { damping: 12, stiffness: 160 } });
  const entra2 = spring({ frame: frame - 10, fps, config: { damping: 12, stiffness: 160 } });
  const sale = interpolate(frame, [total - 8, total], [1, 0], { extrapolateLeft: "clamp" });
  const destello = interpolate(frame, [0, 5], [0.6, 0], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: estilo.fondo, overflow: "hidden" }}>
      <Img src={staticFile(p.imagen)} style={{ position: "absolute", left, top: top + flota, width: w, height: h }} />
      <AbsoluteFill style={{ background: "white", opacity: destello }} />

      <div style={{ position: "absolute", top: 150, left: 70, right: 70, opacity: sale, display: "flex", alignItems: "flex-start", gap: 30 }}>
        {p.numero !== undefined && (
          <div
            style={{
              fontFamily: estilo.serif,
              fontWeight: 900,
              fontSize: 230,
              lineHeight: 0.8,
              color: estilo.acento,
              transform: `scale(${entra}) rotate(${(1 - entra) * -20}deg)`,
              textShadow: `6px 6px 0 ${estilo.tinta}`,
            }}
          >
            {p.numero}
          </div>
        )}
        <div style={{ fontFamily: estilo.serif, color: estilo.tinta, lineHeight: 1 }}>
          <div style={{ fontSize: p.numero !== undefined ? 92 : 104, fontWeight: 400, transform: `translateY(${(1 - entra) * 60}px)`, opacity: entra }}>
            {p.titulo}
          </div>
          {p.titulo2 && (
            <div style={{ fontSize: p.numero !== undefined ? 92 : 112, fontWeight: 900, transform: `translateY(${(1 - entra2) * 60}px)`, opacity: entra2 }}>
              {p.titulo2}
            </div>
          )}
        </div>
      </div>

      {p.subtitulo && (
        <div style={{ position: "absolute", top: 1560, left: 0, right: 0, textAlign: "center", opacity: sale }}>
          <span
            style={{
              fontFamily: estilo.sans,
              fontWeight: 900,
              fontSize: 64,
              color: "white",
              background: estilo.tinta,
              padding: "10px 26px",
              borderRadius: 18,
              display: "inline-block",
              transform: `scale(${entra2})`,
            }}
          >
            {p.subtitulo}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const Mundo: React.FC<MundoProps> = ({ planos, voz }) => {
  const { fps } = useVideoConfig();
  let desde = 0;
  return (
    <AbsoluteFill style={{ background: estilo.fondo }}>
      {planos.map((p, i) => {
        const dur = Math.round(p.segundos * fps);
        const s = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <PlanoVista p={p} />
          </Sequence>
        );
        desde += dur;
        return s;
      })}
      {voz && <Audio src={staticFile(voz)} />}
      <div style={{ position: "absolute", top: 70, left: 70, fontFamily: estilo.sans, fontWeight: 800, fontSize: 30, color: estilo.tinta, opacity: 0.6 }}>
        @elmichipiloto
      </div>
    </AbsoluteFill>
  );
};
