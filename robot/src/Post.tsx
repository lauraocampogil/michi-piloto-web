import { AbsoluteFill, Img, staticFile } from "remotion";
import { estilo } from "./estilo";
import type { Pose } from "./types";

/** Carrusel de Instagram/TikTok: 1080x1350, una imagen por diapositiva. */
export type Diapositiva =
  | { tipo: "portada"; linea1: string; linea2: string; imagen?: string }
  | { tipo: "punto"; numero: number; titulo: string; texto: string; pantalla?: string; pose?: Pose }
  | { tipo: "final"; linea1: string; linea2: string; pose?: Pose };

export type Carrusel = { id: string; palabraClave: string; diapositivas: Diapositiva[] };

export type PostProps = { id: string; n: number; carrusel?: Carrusel };

export const POST = { ancho: 1080, alto: 1350 };

const HANDLE = "@elmichipiloto";

/** El Michi: tu PNG de esa pose (public/michi/<pose>.png). Si aún no existe, no se dibuja nada. */
const Michi: React.FC<{ pose: Pose; size: number; style: React.CSSProperties; imagenes: string[] }> = ({ pose, size, style, imagenes }) =>
  imagenes.includes(pose) ? <Img src={staticFile(`michi/${pose}.png`)} style={{ position: "absolute", width: size, ...style }} /> : null;

const Grano: React.FC = () => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.18, mixBlendMode: "multiply" }}>
    <filter id="g">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#g)" />
  </svg>
);

const Pie: React.FC<{ n: number; total: number }> = ({ n, total }) => (
  <div
    style={{
      position: "absolute",
      bottom: 44,
      left: 72,
      right: 72,
      display: "flex",
      justifyContent: "space-between",
      fontFamily: estilo.sans,
      fontWeight: 600,
      fontSize: 26,
      color: estilo.tinta,
      opacity: 0.7,
    }}
  >
    <span>{HANDLE}</span>
    <span>
      {n + 1}/{total}
      {n + 1 < total ? "  →" : ""}
    </span>
  </div>
);

const TituloSerif: React.FC<{ linea1: string; linea2: string; size: number }> = ({ linea1, linea2, size }) => (
  <div style={{ fontFamily: estilo.serif, fontSize: size, lineHeight: 1.02, color: estilo.tinta, letterSpacing: -1 }}>
    <div style={{ fontWeight: 400 }}>{linea1}</div>
    <div style={{ fontWeight: 700 }}>{linea2}</div>
  </div>
);

export const Post: React.FC<PostProps & { imagenesMichi?: string[] }> = ({ n, carrusel, imagenesMichi = [] }) => {
  if (!carrusel) return null;
  const d = carrusel.diapositivas[n];
  const total = carrusel.diapositivas.length;

  return (
    <AbsoluteFill style={{ background: estilo.fondo }}>
      <Grano />

      {d.tipo === "portada" && (
        <>
          <div style={{ position: "absolute", top: 110, left: 72, right: 72 }}>
            <TituloSerif linea1={d.linea1} linea2={d.linea2} size={112} />
          </div>
          {d.imagen ? (
            <Img
              src={staticFile(d.imagen)}
              style={{ position: "absolute", bottom: 120, left: 140, width: 800, height: 800, objectFit: "contain", mixBlendMode: "multiply" }}
            />
          ) : (
            <Michi pose="sorprendido" size={620} style={{ bottom: 110, left: 230 }} imagenes={imagenesMichi} />
          )}
        </>
      )}

      {d.tipo === "punto" && (
        <>
          <div style={{ position: "absolute", top: 96, left: 72, right: 72, display: "flex", alignItems: "center", gap: 28 }}>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: 56,
                background: estilo.acento,
                color: "white",
                fontFamily: estilo.serif,
                fontWeight: 700,
                fontSize: 70,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {d.numero}
            </div>
            <div style={{ fontFamily: estilo.serif, fontWeight: 700, fontSize: 76, color: estilo.tinta, lineHeight: 1 }}>{d.titulo}</div>
          </div>
          <div
            style={{
              position: "absolute",
              top: 250,
              left: 72,
              right: 72,
              fontFamily: estilo.sans,
              fontWeight: 600,
              fontSize: 40,
              lineHeight: 1.3,
              color: estilo.tinta,
            }}
          >
            {d.texto}
          </div>
          {d.pantalla && (
            <div
              style={{
                position: "absolute",
                top: 520,
                left: 72,
                width: 900,
                height: 640,
                borderRadius: 28,
                overflow: "hidden",
                border: `5px solid ${estilo.tinta}`,
                boxShadow: `16px 16px 0 ${estilo.tinta}`,
                background: "white",
              }}
            >
              <Img src={staticFile(d.pantalla)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top left" }} />
            </div>
          )}
          {d.pose && <Michi pose={d.pose} size={240} style={{ bottom: 70, right: 24 }} imagenes={imagenesMichi} />}
        </>
      )}

      {d.tipo === "final" && (
        <>
          <div style={{ position: "absolute", top: 150, left: 72, right: 72 }}>
            <TituloSerif linea1={d.linea1} linea2={d.linea2} size={100} />
          </div>
          <Michi pose={d.pose ?? "saluda"} size={600} style={{ bottom: 110, left: 240 }} imagenes={imagenesMichi} />
        </>
      )}

      <Pie n={n} total={total} />
    </AbsoluteFill>
  );
};
