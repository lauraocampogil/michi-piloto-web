import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Palabra, Pose } from "../types";

const C = {
  pelo: "#F6EDDF",
  peloSombra: "#E6D8C3",
  linea: "#2B2420",
  orejaIn: "#F2A9A0",
  ojo: "#231C19",
  nariz: "#E8898A",
  mejilla: "#F4B3A6",
  montura: "#B3301D",
  cristal: "#38414F",
  correa: "#5B2D22",
  bufanda: "#E2492F",
  bufandaSombra: "#B8361F",
};

type Props = {
  pose: Pose;
  palabras?: Palabra[];
  /** segundo del vídeo en el que empieza la escena (para sincronizar la boca) */
  inicio?: number;
  size: number;
  style?: React.CSSProperties;
};

/** El Michi Piloto dibujado en vectores: parpadea, mueve orejas y cola, habla y cambia de expresión. */
export const MichiSVG: React.FC<Props> = ({ pose, palabras = [], inicio = 0, size, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const tVideo = inicio + t;

  // Entrada con salto
  const entrada = spring({ frame, fps, config: { damping: 9, stiffness: 120 } });
  const salto = interpolate(entrada, [0, 1], [160, 0]);

  // Respiración y balanceo
  const respira = 1 + Math.sin(t * Math.PI * 1.4) * 0.012;
  const balanceo = Math.sin(t * Math.PI * 0.9) * 2;

  // Parpadeo cada ~3,2 s
  const ciclo = (frame + 20) % Math.round(fps * 3.2);
  const parpadeo = ciclo < 5 ? interpolate(ciclo, [0, 2, 5], [1, 0.08, 1]) : 1;

  // Orejas: pequeño tic de vez en cuando
  const ticOreja = (frame + 40) % Math.round(fps * 4.1) < 8 ? Math.sin(((frame + 40) % 8) / 8 * Math.PI) * 10 : 0;
  const cola = Math.sin(t * Math.PI * 1.2) * 14;

  // Boca sincronizada con la voz
  const hablando = palabras.some((p) => tVideo >= p.start && tVideo <= p.end);
  const abre = hablando ? 0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 7.5)) : 0;

  // Gafas: bajan en la pose "gafas-abajo"
  const bajaGafas = pose === "gafas-abajo"
    ? spring({ frame: frame - 8, fps, config: { damping: 12, stiffness: 160 } })
    : 0;
  const gafasY = interpolate(bajaGafas, [0, 1], [0, 92]);

  // Brazo derecho (del espectador): saluda o señala
  const saludo = pose === "saluda" ? Math.sin(t * Math.PI * 4) * 22 - 40 : 0;
  const senala = pose === "senalando" ? -70 : 0;
  const brazo = pose === "saluda" ? saludo : senala;

  const sorpresa = pose === "sorprendido" ? 1 : 0;
  const ojoEsc = 1 + sorpresa * 0.18;
  const cejaIzq = pose === "preocupado" ? 14 : pose === "sorprendido" ? -10 : pose === "guino" ? 4 : 0;
  const cejaDer = pose === "preocupado" ? -14 : pose === "sorprendido" ? 10 : pose === "guino" ? -8 : 0;
  const cejaY = pose === "sorprendido" ? -12 : 0;

  return (
    <svg
      viewBox="0 0 400 540"
      width={size}
      height={(size * 540) / 400}
      style={{
        position: "absolute",
        overflow: "visible",
        transform: `translateY(${salto}px) rotate(${balanceo}deg)`,
        opacity: Math.min(1, entrada * 1.5),
        ...style,
      }}
    >
      {/* Cola */}
      <g transform={`rotate(${cola} 250 455)`}>
        <path d="M250 460 C330 470 360 400 345 330 C338 300 360 285 372 300 C392 360 380 470 290 495 Z"
          fill={C.pelo} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
      </g>

      {/* Cuerpo */}
      <g transform={`translate(200 430) scale(1 ${respira}) translate(-200 -430)`}>
        <ellipse cx={200} cy={430} rx={98} ry={92} fill={C.pelo} stroke={C.linea} strokeWidth={6} />
        <ellipse cx={200} cy={448} rx={58} ry={62} fill="#FFF8EE" />
        <ellipse cx={160} cy={515} rx={34} ry={18} fill={C.pelo} stroke={C.linea} strokeWidth={6} />
        <ellipse cx={240} cy={515} rx={34} ry={18} fill={C.pelo} stroke={C.linea} strokeWidth={6} />
        {/* Brazo izquierdo */}
        <path d="M118 395 C100 430 104 468 128 478 C142 482 150 470 146 455 L140 410 Z"
          fill={C.pelo} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
      </g>

      {/* Brazo derecho */}
      <g transform={`rotate(${brazo} 280 395)`}>
        <path d="M262 392 C300 400 318 440 300 470 C290 485 270 480 268 462 L262 415 Z"
          fill={C.pelo} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
      </g>

      {/* Bufanda */}
      <path d="M118 332 C170 362 230 362 282 332 L290 360 C230 392 170 392 110 360 Z"
        fill={C.bufanda} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
      <g transform={`rotate(${Math.sin(t * Math.PI * 2) * 6} 255 365)`}>
        <path d="M250 362 L300 420 L268 428 L242 372 Z" fill={C.bufandaSombra} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
      </g>

      {/* Orejas */}
      <g transform={`rotate(${-ticOreja} 120 120)`}>
        <path d="M78 150 L104 18 L176 98 Z" fill={C.pelo} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
        <path d="M98 128 L110 52 L152 100 Z" fill={C.orejaIn} />
        <path d="M104 18 L96 -6 M104 18 L112 -4" stroke={C.linea} strokeWidth={5} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${ticOreja * 0.6} 280 120)`}>
        <path d="M322 150 L296 18 L224 98 Z" fill={C.pelo} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
        <path d="M302 128 L290 52 L248 100 Z" fill={C.orejaIn} />
        <path d="M296 18 L304 -6 M296 18 L288 -4" stroke={C.linea} strokeWidth={5} strokeLinecap="round" />
      </g>

      {/* Cabeza */}
      <path d="M200 88 C300 88 352 150 350 222 C362 236 360 256 344 262 C330 316 270 348 200 348
               C130 348 70 316 56 262 C40 256 38 236 50 222 C48 150 100 88 200 88 Z"
        fill={C.pelo} stroke={C.linea} strokeWidth={6} strokeLinejoin="round" />
      <ellipse cx={200} cy={290} rx={70} ry={44} fill="#FFF8EE" />

      {/* Mejillas */}
      <ellipse cx={108} cy={276} rx={24} ry={13} fill={C.mejilla} opacity={0.8} />
      <ellipse cx={292} cy={276} rx={24} ry={13} fill={C.mejilla} opacity={0.8} />

      {/* Ojos */}
      <g transform={`translate(150 222) scale(${ojoEsc} ${ojoEsc * parpadeo}) translate(-150 -222)`}>
        <ellipse cx={150} cy={222} rx={27} ry={32} fill={C.ojo} />
        <circle cx={160} cy={208} r={9} fill="#fff" />
        <circle cx={142} cy={234} r={4} fill="#fff" />
      </g>
      {pose === "guino" ? (
        <path d="M222 226 Q250 208 278 226" stroke={C.ojo} strokeWidth={8} fill="none" strokeLinecap="round" />
      ) : (
        <g transform={`translate(250 222) scale(${ojoEsc} ${ojoEsc * parpadeo}) translate(-250 -222)`}>
          <ellipse cx={250} cy={222} rx={27} ry={32} fill={C.ojo} />
          <circle cx={260} cy={208} r={9} fill="#fff" />
          <circle cx={242} cy={234} r={4} fill="#fff" />
        </g>
      )}

      {/* Cejas */}
      <path d={`M124 ${176 + cejaY} L172 ${176 + cejaY}`} stroke={C.linea} strokeWidth={7} strokeLinecap="round"
        transform={`rotate(${cejaIzq} 148 ${176 + cejaY})`} />
      <path d={`M228 ${176 + cejaY} L276 ${176 + cejaY}`} stroke={C.linea} strokeWidth={7} strokeLinecap="round"
        transform={`rotate(${cejaDer} 252 ${176 + cejaY})`} />

      {/* Nariz y boca */}
      <path d="M188 262 L212 262 L200 276 Z" fill={C.nariz} stroke={C.linea} strokeWidth={4} strokeLinejoin="round" />
      {abre > 0.05 || sorpresa ? (
        <g>
          <ellipse cx={200} cy={300} rx={sorpresa ? 20 : 26} ry={6 + (sorpresa ? 18 : abre * 20)} fill="#4A1E1A" stroke={C.linea} strokeWidth={4} />
          <ellipse cx={200} cy={308 + abre * 6} rx={12} ry={5 + abre * 4} fill="#E86B6B" />
        </g>
      ) : pose === "preocupado" ? (
        <path d="M176 302 Q188 294 200 302 Q212 310 224 302" stroke={C.linea} strokeWidth={5} fill="none" strokeLinecap="round" />
      ) : (
        <path d="M172 290 Q186 308 200 292 Q214 308 228 290" stroke={C.linea} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* Bigotes */}
      <path d="M40 270 L96 280 M44 296 L98 292 M360 270 L304 280 M356 296 L302 292"
        stroke={C.linea} strokeWidth={4} strokeLinecap="round" />

      {/* Gota de sudor */}
      {pose === "preocupado" ? (
        <path d={`M330 ${150 + (frame % 40)} q12 20 0 28 q-12 -8 0 -28 Z`} fill="#8EC5F0" stroke={C.linea} strokeWidth={3} />
      ) : null}

      {/* Gafas de aviador */}
      <g transform={`translate(0 ${gafasY})`}>
        <path d="M52 136 Q200 104 348 136" stroke={C.correa} strokeWidth={16} fill="none" strokeLinecap="round" />
        <circle cx={150} cy={130} r={42} fill={C.cristal} stroke={C.montura} strokeWidth={14} />
        <circle cx={250} cy={130} r={42} fill={C.cristal} stroke={C.montura} strokeWidth={14} />
        <path d="M185 128 Q200 118 215 128" stroke={C.montura} strokeWidth={12} fill="none" strokeLinecap="round" />
        <path d="M128 116 Q140 104 156 106" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.8} />
        <path d="M228 116 Q240 104 256 106" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.8} />
        <circle cx={150} cy={130} r={49} fill="none" stroke={C.linea} strokeWidth={4} />
        <circle cx={250} cy={130} r={49} fill="none" stroke={C.linea} strokeWidth={4} />
      </g>
    </svg>
  );
};
