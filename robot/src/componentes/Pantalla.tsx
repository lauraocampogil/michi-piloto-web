import { Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "../estilo";

const esVideo = (ruta: string) => /\.(mp4|webm|mov)$/i.test(ruta);

/** La herramienta real: entra en 3D, flota un poco y hace un zoom lento. */
export const Pantalla: React.FC<{ ruta?: string; titulo?: string; compacta?: boolean }> = ({ ruta, titulo, compacta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = spring({ frame: frame - 3, fps, config: { damping: 15, stiffness: 120 } });
  const zoom = interpolate(frame, [0, 300], [1, 1.12], { extrapolateRight: "clamp" });
  const flota = Math.sin((frame / fps) * Math.PI * 0.8) * 6;

  const caja: React.CSSProperties = {
    position: "absolute",
    top: compacta ? 400 : 380,
    left: compacta ? 110 : 70,
    width: compacta ? 860 : 940,
    height: compacta ? 720 : 860,
    borderRadius: 32,
    overflow: "hidden",
    border: `5px solid ${estilo.tinta}`,
    background: estilo.suave,
    boxShadow: `18px 18px 0 ${estilo.tinta}`,
    transform: `perspective(1600px) rotateX(${(1 - e) * 28}deg) rotateZ(${(1 - e) * 4}deg) translateY(${(1 - e) * 200 + flota}px)`,
    opacity: Math.min(1, e * 1.5),
  };
  const media: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "top",
    transform: `scale(${zoom})`,
    transformOrigin: "30% 20%",
  };

  return (
    <div style={caja}>
      {!ruta ? (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: estilo.serif, fontSize: 64 }}>
          {titulo}
        </div>
      ) : esVideo(ruta) ? (
        <OffthreadVideo src={staticFile(ruta)} muted style={media} />
      ) : (
        <Img src={staticFile(ruta)} style={media} />
      )}
    </div>
  );
};
