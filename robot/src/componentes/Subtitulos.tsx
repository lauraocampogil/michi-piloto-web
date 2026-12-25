import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "../estilo";
import type { Palabra } from "../types";

const POR_GRUPO = 3;

/** Subtítulos palabra por palabra: cada palabra entra con un golpe y la que suena va en rojo. */
export const Subtitulos: React.FC<{ palabras: Palabra[]; top: number }> = ({ palabras, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const actual = palabras.findIndex((p) => t >= p.start && t < p.end + 0.12);
  if (actual === -1) return null;

  const inicio = Math.floor(actual / POR_GRUPO) * POR_GRUPO;
  const grupo = palabras.slice(inicio, inicio + POR_GRUPO);

  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, textAlign: "center" }}>
      {grupo.map((p, i) => {
        const idx = inicio + i;
        if (idx > actual) return null;
        const golpe = spring({ frame: frame - Math.round(p.start * fps), fps, config: { damping: 10, stiffness: 260 } });
        const activa = idx === actual;
        return (
          <span
            key={idx}
            style={{
              display: "inline-block",
              margin: "0 10px",
              fontFamily: estilo.sans,
              fontWeight: 800,
              fontSize: 78,
              lineHeight: 1.15,
              textTransform: "uppercase",
              letterSpacing: -1,
              color: activa ? "#fff" : estilo.tinta,
              WebkitTextStroke: activa ? "0px" : "0px",
              textShadow: activa ? "none" : `0 0 18px ${estilo.fondo}, 0 0 6px ${estilo.fondo}, 0 0 2px ${estilo.fondo}`,
              background: activa ? estilo.acento : "transparent",
              padding: "0 14px",
              borderRadius: 14,
              transform: `scale(${0.6 + golpe * 0.4}) rotate(${activa ? -2 : 0}deg)`,
            }}
          >
            {p.w}
          </span>
        );
      })}
    </div>
  );
};
