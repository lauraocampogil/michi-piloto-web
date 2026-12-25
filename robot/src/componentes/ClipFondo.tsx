import { AbsoluteFill, Loop, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/** El clip de IA del Michi a pantalla completa, ajustado a la duración de su escena. */
export const ClipFondo: React.FC<{ src: string; duracionClip?: number; framesEscena: number }> = ({
  src,
  duracionClip,
  framesEscena,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const segEscena = framesEscena / fps;
  const d = duracionClip ?? segEscena;
  const velocidad = Math.max(0.5, Math.min(1.6, d / segEscena));
  const framesClip = Math.max(1, Math.floor((d / velocidad) * fps));
  const zoom = interpolate(frame, [0, framesEscena], [1.04, 1.12]);

  const video = (
    <OffthreadVideo
      src={staticFile(src)}
      muted
      playbackRate={velocidad}
      style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }}
    />
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {framesClip < framesEscena ? <Loop durationInFrames={framesClip}>{video}</Loop> : video}
    </AbsoluteFill>
  );
};
