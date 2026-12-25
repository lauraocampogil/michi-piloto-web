import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Cierre, Gancho, Punto } from "./componentes/Escenas";
import { Subtitulos } from "./componentes/Subtitulos";
import { estilo } from "./estilo";
import type { ReelProps } from "./types";

/** Fondo gris con una cuadrícula de puntos que se desplaza despacio y grano de papel. */
const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const d = (frame * 0.6) % 48;
  return (
    <AbsoluteFill style={{ backgroundColor: estilo.fondo }}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${estilo.tinta}22 2px, transparent 2px)`,
          backgroundSize: "48px 48px",
          backgroundPosition: `${d}px ${d}px`,
        }}
      />
      <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.12 }}>
        <filter id="grano">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 3} />
        </filter>
        <rect width="100%" height="100%" filter="url(#grano)" />
      </svg>
    </AbsoluteFill>
  );
};

const Progreso: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div style={{ position: "absolute", top: 0, left: 0, height: 12, width: `${(frame / durationInFrames) * 100}%`, background: estilo.acento }} />
  );
};

export const Reel: React.FC<ReelProps> = ({ id, guion, tiempos }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!guion || !tiempos) return null;

  return (
    <AbsoluteFill>
      <Fondo />
      {guion.escenas.map((escena, i) => {
        const t = tiempos.escenas[i];
        const desde = Math.round(t.start * fps);
        const hasta = i === guion.escenas.length - 1 ? durationInFrames : Math.round(tiempos.escenas[i + 1].start * fps);
        const comun = { escena, palabras: tiempos.palabras, inicio: desde / fps, frames: Math.max(1, hasta - desde) };
        return (
          <Sequence key={i} from={desde} durationInFrames={Math.max(1, hasta - desde)}>
            {escena.tipo === "gancho" ? (
              <Gancho guion={guion} {...comun} />
            ) : escena.tipo === "punto" ? (
              <Punto {...comun} />
            ) : (
              <Cierre guion={guion} {...comun} />
            )}
          </Sequence>
        );
      })}
      <Subtitulos palabras={tiempos.palabras} top={1590} />
      <Progreso />
      {tiempos.conVoz ? <Audio src={staticFile(`${id}/voz.mp3`)} /> : null}
    </AbsoluteFill>
  );
};
