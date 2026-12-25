import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/oswald/700.css";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "./estilo";

/**
 * Formato viral: sin textos arriba. Cámara siempre en movimiento, transiciones con barrido,
 * subtítulos grandes en el centro, la web real con el cursor haciendo clic, efectos de sonido
 * y el Michi cambiando de gesto. En los textos, *así* marca la palabra en rojo.
 */
type Zona = { x: number; y: number; w: number; h: number }; // fracciones de la captura

export type EscenaViral =
  | { tipo: "gancho"; segundos: number; texto: string; pose: string }
  | { tipo: "lista"; segundos: number; texto: string; pose: string; capturas: string[] }
  | { tipo: "paso"; segundos: number; texto: string; pose: string; numero: number; nombre: string; captura: string; ancho: number; alto: number; zona: Zona }
  | { tipo: "cierre"; segundos: number; texto: string; pose: string; palabra: string }
  | { tipo: "recibo"; segundos: number; texto: string; pose: string; lineas: string[] }
  | { tipo: "cambio"; segundos: number; texto: string; pose: string; numero: number; pago: string; gratis: string; color: string; puntos: string[] }
  | { tipo: "buscador"; segundos: number; texto: string; pose: string; sitio: string; busqueda: string; resultados: string[] }
  | { tipo: "alerta"; segundos: number; texto: string; pose: string; web: string }
  | { tipo: "multa"; segundos: number; texto: string; pose: string; numero: number; tema: string; cantidad: number; hasta?: boolean; motivo: string; arreglo: string; fuente: string }
  | { tipo: "prompt"; segundos: number; texto: string; pose: string; prompt: string };

export type Palabra = { start: number; end: number };
export type ViralProps = { escenas: (EscenaViral & { voz?: string; palabras?: Palabra[] })[]; voz?: string; musica?: string };

const COND = "Oswald, 'Arial Narrow', sans-serif";
const ROJO = estilo.acento;
const TINTA = estilo.tinta;
const FONDO = "#ECEAE4";
const muelle = (f: number, fps: number, d = 0, damping = 13, stiffness = 170) => spring({ frame: f - d, fps, config: { damping, stiffness } });

// ---------- subtítulos fluidos ----------
// Cada palabra sube con un fundido y un desenfoque suave; la palabra clave lleva un subrayado rojo
// que se dibuja detrás. Al cambiar de grupo, el anterior sale hacia arriba mientras entra el siguiente.

const suave = Easing.bezier(0.22, 1, 0.36, 1);

const Subtitulos: React.FC<{ texto: string; frames: number; tiempos?: Palabra[] }> = ({ texto, frames, tiempos }) => {
  const frame = useCurrentFrame();
  const palabras = texto.split(" ");
  const grupos: { palabras: string[]; desde: number }[] = [];
  let actual: string[] = [];
  let desde = 0;
  for (let i = 0; i < palabras.length; i++) {
    const w = palabras[i];
    const largo = [...actual, w].join(" ").replace(/\*/g, "").length;
    if (actual.length && (actual.length >= 3 || largo > 13)) {
      grupos.push({ palabras: actual, desde });
      actual = [];
      desde = i;
    }
    actual.push(w);
  }
  if (actual.length) grupos.push({ palabras: actual, desde });

  const letras = palabras.map((w) => w.replace(/\*/g, "").length + 3);
  const total = letras.reduce((x, y) => x + y, 0);
  const util = frames - 10;
  const inicio: number[] = [];
  let acc = 0;
  for (const l of letras) {
    inicio.push(4 + (acc / total) * util);
    acc += l;
  }
  if (tiempos && tiempos.length === palabras.length) {
    tiempos.forEach((t, i) => (inicio[i] = t.start * 30));
  }
  const g = Math.max(0, grupos.findIndex((gr, k) => k === grupos.length - 1 || frame < inicio[grupos[k + 1].desde]));

  const pinta = (k: number, saliendo: number) => {
    const gr = grupos[k];
    if (!gr) return null;
    return (
      <div
        key={k}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          textAlign: "center",
          whiteSpace: "nowrap",
          transform: `translateY(${-saliendo * 70}px) scale(${1 - saliendo * 0.08})`,
          opacity: 1 - saliendo,
          filter: saliendo > 0.01 ? `blur(${saliendo * 10}px)` : undefined,
        }}
      >
        {gr.palabras.map((w, j) => {
          const i = gr.desde + j;
          const p = interpolate(frame, [inicio[i] - 2, inicio[i] + 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
          const rojo = w.includes("*");
          const raya = interpolate(frame, [inicio[i] + 3, inicio[i] + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
          return (
            <span
              key={j}
              style={{
                position: "relative",
                display: "inline-block",
                margin: "0 20px",
                fontFamily: COND,
                fontSize: 116,
                lineHeight: 1.1,
                textTransform: "uppercase",
                color: rojo ? "white" : TINTA,
                opacity: p,
                transform: `translateY(${(1 - p) * 45}px)`,
                filter: p < 0.99 ? `blur(${(1 - p) * 8}px)` : undefined,
              }}
            >
              {rojo && (
                <span
                  style={{
                    position: "absolute",
                    left: -16,
                    right: -16,
                    top: 8,
                    bottom: 2,
                    background: ROJO,
                    borderRadius: 14,
                    transform: `scaleX(${raya}) rotate(-1.5deg)`,
                    transformOrigin: "left center",
                    zIndex: -1,
                  }}
                />
              )}
              <span style={{ position: "relative", color: rojo ? (raya > 0.4 ? "white" : ROJO) : TINTA }}>{w.replace(/\*/g, "")}</span>
            </span>
          );
        })}
      </div>
    );
  };

  const cambio = g > 0 ? inicio[grupos[g].desde] : -100;
  const salida = interpolate(frame, [cambio - 1, cambio + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
  return (
    <div style={{ position: "absolute", top: 1215, left: 0, right: 0, height: 160, isolation: "isolate" }}>
      {g > 0 && salida < 1 && pinta(g - 1, salida)}
      {pinta(g, 0)}
    </div>
  );
};

// ---------- piezas ----------

const Navegador: React.FC<{ captura: string; ancho: number; alto: number; zona: Zona; frames: number }> = ({ captura, ancho, alto, zona, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = muelle(frame, fps, 2, 16, 120);
  const W = 940;
  const H = Math.min(860, (W * alto) / ancho);
  // La cámara empuja hacia la zona importante a mitad de escena.
  const push = interpolate(frame, [frames * 0.35, frames * 0.75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const cx = (zona.x + zona.w / 2) * W;
  const cy = (zona.y + zona.h / 2) * ((W * alto) / ancho);
  const zoom = 1 + push * 0.55;
  const dx = (W / 2 - cx) * push * 0.9;
  const dy = (H / 2 - cy) * push * 0.9;
  // Cursor: entra desde abajo a la derecha, llega a la zona y hace clic.
  const llega = interpolate(frame, [frames * 0.15, frames * 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0, 0.2, 1) });
  const clic = frames * 0.42;
  const pulsa = frame > clic && frame < clic + 6 ? 0.85 : 1;
  const anillo = interpolate(frame, [clic, clic + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const marca = interpolate(frame, [clic, clic + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zx = zona.x * W;
  const zy = zona.y * ((W * alto) / ancho);
  const zw = zona.w * W;
  const zh = zona.h * ((W * alto) / ancho);
  return (
    <div
      style={{
        position: "absolute",
        top: 260,
        left: 70,
        width: W,
        height: H + 64,
        borderRadius: 28,
        background: "white",
        overflow: "hidden",
        boxShadow: "0 40px 80px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.1)",
        transform: `perspective(2200px) rotateX(${(1 - entra) * 35 + 4}deg) rotateY(${(1 - entra) * -12}deg) translateY(${(1 - entra) * 500}px) scale(${0.8 + entra * 0.2})`,
        opacity: Math.min(1, entra * 2),
      }}
    >
      <div style={{ height: 64, display: "flex", alignItems: "center", gap: 10, padding: "0 22px", background: "#F3F2EF", borderBottom: "1px solid #E2E0DB" }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
        ))}
        <div style={{ marginLeft: 18, flex: 1, height: 36, borderRadius: 10, background: "white", border: "1px solid #E2E0DB" }} />
      </div>
      <div style={{ position: "relative", width: W, height: H, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, transformOrigin: `${W / 2}px ${H / 2}px`, transform: `translate(${dx}px, ${dy}px) scale(${zoom})` }}>
          <Img src={staticFile(captura)} style={{ width: W, display: "block" }} />
          <div style={{ position: "absolute", left: zx - 10, top: zy - 6, width: zw + 20, height: zh + 12, borderRadius: 12, background: `rgba(226,73,47,${0.14 * marca})`, border: `4px solid rgba(226,73,47,${marca})` }} />
          <div
            style={{
              position: "absolute",
              left: zx + zw * 0.5 - 60,
              top: zy + zh * 0.5 - 60,
              width: 120,
              height: 120,
              borderRadius: 60,
              border: `6px solid ${ROJO}`,
              transform: `scale(${0.3 + anillo * 1.4})`,
              opacity: anillo > 0 ? 1 - anillo : 0,
            }}
          />
          <svg
            width="54"
            height="64"
            viewBox="0 0 24 28"
            style={{
              position: "absolute",
              left: interpolate(llega, [0, 1], [W + 100, zx + zw * 0.5]),
              top: interpolate(llega, [0, 1], [H + 200, zy + zh * 0.5]),
              transform: `scale(${pulsa})`,
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.3))",
            }}
          >
            <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill="black" stroke="white" strokeWidth="1.6" />
          </svg>
        </div>
      </div>
    </div>
  );
};

const Numero: React.FC<{ n: number; nombre: string }> = ({ n, nombre }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = muelle(frame, fps, 8, 9, 260);
  const p = muelle(frame, fps, 14, 12);
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 170,
          left: 30,
          width: 190,
          height: 190,
          borderRadius: 95,
          background: ROJO,
          color: "white",
          fontFamily: COND,
          fontSize: 140,
          lineHeight: "190px",
          textAlign: "center",
          boxShadow: `8px 8px 0 ${TINTA}`,
          transform: `scale(${3 - g * 2}) rotate(${(1 - g) * -30}deg)`,
          opacity: Math.min(1, g * 3),
          zIndex: 5,
        }}
      >
        {n}
      </div>
      <div
        style={{
          position: "absolute",
          top: 205,
          left: 240,
          fontFamily: COND,
          fontSize: 76,
          background: TINTA,
          color: "white",
          padding: "4px 28px 10px",
          borderRadius: 16,
          transform: `translateX(${(1 - p) * -60}px)`,
          opacity: p,
          zIndex: 5,
        }}
      >
        {nombre}
      </div>
    </>
  );
};

const Michi: React.FC<{ pose: string; grande?: boolean }> = ({ pose, grande }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = muelle(frame, fps, 0, 9, 220);
  const habla = 1 + Math.abs(Math.sin(frame * 0.6)) * 0.03;
  const balanceo = Math.sin(frame / 8) * 3;
  const w = grande ? 600 : 560;
  return (
    <Img
      src={staticFile(`michi/${pose}.png`)}
      style={{
        position: "absolute",
        width: w,
        right: grande ? 240 : -40,
        bottom: grande ? -150 : -70,
        transform: `translateY(${(1 - e) * 300}px) scale(${(0.7 + e * 0.3) * habla}) rotate(${balanceo}deg)`,
        transformOrigin: "bottom center",
        zIndex: 4,
      }}
    />
  );
};

// ---------- escenas ----------

const Gancho: React.FC<{ e: Extract<EscenaViral, { tipo: "gancho" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = muelle(frame, fps, 0, 14);
  const temblor = frame > 8 && frame < 26 ? Math.sin(frame * 3.1) * 14 : 0;
  const banner = muelle(frame, fps, 8, 8, 260);
  const glitch = frame > 8 && frame < 26 && frame % 4 < 2;
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 300,
          left: 90,
          width: 900,
          height: 620,
          borderRadius: 28,
          background: "#1C1B1A",
          boxShadow: "0 40px 80px rgba(0,0,0,0.3)",
          transform: `rotate(${-3 + (1 - a) * 10}deg) translateX(${temblor}px) scale(${0.8 + a * 0.2})`,
          padding: 40,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 34,
          color: "#E8E6E1",
          lineHeight: 1.6,
        }}
      >
        <div style={{ opacity: 0.5 }}>~/mi-app $ claude</div>
        <div>
          <span style={{ color: "#D97757" }}>✻</span> Refactorizando el login…
        </div>
        <div style={{ opacity: 0.5 }}>██████████████░░░░ 78%</div>
        <div
          style={{
            marginTop: 40,
            background: ROJO,
            color: "white",
            borderRadius: 14,
            padding: "18px 24px",
            fontWeight: 700,
            transform: `scale(${banner}) translateX(${glitch ? 12 : 0}px)`,
            boxShadow: glitch ? "-8px 0 0 #2BD9E8, 8px 0 0 #F7E02B" : "none",
          }}
        >
          ⚠ Usage limit reached
          <div style={{ fontWeight: 400, fontSize: 28, opacity: 0.9 }}>Your limit resets in 4h 59m</div>
        </div>
      </div>
      <Michi pose={e.pose} />
    </>
  );
};

const Lista: React.FC<{ e: Extract<EscenaViral, { tipo: "lista" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {e.capturas.map((c, i) => {
        const s = muelle(frame, fps, 4 + i * 6, 11);
        const mid = (e.capturas.length - 1) / 2;
        const ang = (i - mid) * 8;
        return (
          <div
            key={c}
            style={{
              position: "absolute",
              top: 360 + Math.abs(i - mid) * 40,
              left: 320 + (i - mid) * 115,
              width: 440,
              height: 540,
              borderRadius: 24,
              overflow: "hidden",
              background: "white",
              boxShadow: "0 30px 60px rgba(0,0,0,0.2)",
              transform: `rotate(${ang * s}deg) translateY(${(1 - s) * 900}px)`,
              border: "4px solid white",
            }}
          >
            <Img src={staticFile(c)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top left" }} />
            <div style={{ position: "absolute", top: 14, left: 14, width: 64, height: 64, borderRadius: 32, background: ROJO, color: "white", fontFamily: COND, fontSize: 46, lineHeight: "64px", textAlign: "center" }}>{i + 1}</div>
          </div>
        );
      })}
      <Michi pose={e.pose} />
    </>
  );
};

const Cierre: React.FC<{ e: Extract<EscenaViral, { tipo: "cierre" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = muelle(frame, fps, 4, 8, 240);
  return (
    <>
      <div style={{ position: "absolute", top: 380, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontFamily: COND, fontSize: 110, color: TINTA }}>COMENTA</div>
        <div style={{ display: "inline-block", marginTop: 10, fontFamily: COND, fontSize: 230, color: "white", background: ROJO, borderRadius: 30, padding: "0 60px", transform: `rotate(-4deg) scale(${s})`, boxShadow: `14px 14px 0 ${TINTA}` }}>
          {e.palabra}
        </div>
      </div>
      {Array.from({ length: 26 }).map((_, i) => {
        const t = Math.max(0, frame - 6);
        const ang = (i / 26) * Math.PI * 2;
        const v = 18 + (i % 5) * 4;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 540 + Math.cos(ang) * v * t,
              top: 700 + Math.sin(ang) * v * t + 0.9 * t * t,
              width: 18,
              height: 30,
              background: [ROJO, TINTA, "#F2B705", "#5FA8F5"][i % 4],
              transform: `rotate(${t * 20 + i * 30}deg)`,
              opacity: t > 0 ? Math.max(0, 1 - t / 40) : 0,
            }}
          />
        );
      })}
      <Michi pose={e.pose} grande />
    </>
  );
};


// ---------- escenas de "deja de pagar" ----------

const Recibo: React.FC<{ e: Extract<EscenaViral, { tipo: "recibo" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const imprime = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: "clamp", easing: suave });
  const sello = muelle(frame, fps, 34, 8, 260);
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 230,
          left: 210,
          width: 660,
          height: 860 * imprime,
          overflow: "hidden",
          background: "white",
          boxShadow: "0 30px 60px rgba(0,0,0,0.18)",
          transform: "rotate(-2deg)",
          fontFamily: "'JetBrains Mono', monospace",
          color: TINTA,
        }}
      >
        <div style={{ padding: "50px 50px 0" }}>
          <div style={{ textAlign: "center", fontSize: 40, fontWeight: 700, letterSpacing: 4 }}>SUSCRIPCIONES</div>
          <div style={{ textAlign: "center", fontSize: 26, opacity: 0.5, marginTop: 6 }}>cada mes · cada mes · cada mes</div>
          <div style={{ borderTop: "3px dashed #BBB", margin: "34px 0" }} />
          {e.lineas.map((l, i) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 40, marginBottom: 30, opacity: interpolate(frame, [6 + i * 5, 12 + i * 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
              <span>{l}</span>
              <span>€€€</span>
            </div>
          ))}
          <div style={{ borderTop: "3px dashed #BBB", margin: "20px 0 30px" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 46, fontWeight: 700 }}>
            <span>TOTAL</span>
            <span style={{ color: ROJO }}>DEMASIADO</span>
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 560,
          left: 200,
          fontFamily: COND,
          fontSize: 150,
          color: ROJO,
          border: `12px solid ${ROJO}`,
          borderRadius: 24,
          padding: "0 40px",
          transform: `rotate(-14deg) scale(${2.4 - sello * 1.4})`,
          opacity: sello,
          background: "rgba(255,255,255,0.75)",
        }}
      >
        CANCELADO
      </div>
      <Michi pose={e.pose} />
    </>
  );
};

const Cambio: React.FC<{ e: Extract<EscenaViral, { tipo: "cambio" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = muelle(frame, fps, 0, 15, 150);
  // La tarjeta de pago se tacha y luego gira para mostrar la gratis.
  const tacha = interpolate(frame, [12, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
  const giro = interpolate(frame, [26, 42], [0, 180], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const badge = muelle(frame, fps, 42, 8, 260);
  const num = muelle(frame, fps, 4, 9, 260);
  const cara: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: 40,
    backfaceVisibility: "hidden",
    boxShadow: "0 40px 80px rgba(0,0,0,0.2)",
    padding: 56,
    display: "flex",
    flexDirection: "column",
  };
  const monograma = (txt: string, bg: string) => (
    <div style={{ width: 150, height: 150, borderRadius: 36, background: bg, color: "white", fontFamily: COND, fontSize: 96, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {txt.slice(0, 1).toUpperCase()}
    </div>
  );
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 250,
          left: 140,
          width: 800,
          height: 860,
          perspective: 2400,
          transform: `translateY(${(1 - entra) * 700}px) rotate(${(1 - entra) * 8}deg)`,
        }}
      >
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `rotateY(${giro}deg)` }}>
          <div style={{ ...cara, background: "#F4F2EE" }}>
            {monograma(e.pago, "#9A968F")}
            <div style={{ position: "relative", display: "inline-block", alignSelf: "flex-start", marginTop: 44, fontFamily: estilo.sans, fontWeight: 800, fontSize: 96, color: "#77736D" }}>
              {e.pago}
              <div style={{ position: "absolute", left: -10, top: "52%", height: 14, width: `${tacha * 110}%`, background: ROJO, borderRadius: 7, transform: "rotate(-4deg)" }} />
            </div>
            <div style={{ marginTop: 30, fontFamily: COND, fontSize: 60, color: "#9A968F" }}>DE PAGO · CADA MES</div>
          </div>
          <div style={{ ...cara, background: "white", transform: "rotateY(180deg)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              {monograma(e.gratis, e.color)}
              <div style={{ fontFamily: COND, fontSize: 64, color: "white", background: "#1F9D55", borderRadius: 20, padding: "6px 30px", transform: `scale(${badge}) rotate(6deg)` }}>GRATIS</div>
            </div>
            <div style={{ marginTop: 40, fontFamily: estilo.sans, fontWeight: 800, fontSize: 100, color: TINTA }}>{e.gratis}</div>
            <div style={{ fontFamily: estilo.sans, fontSize: 36, color: "#77736D", marginTop: 6 }}>en lugar de {e.pago}</div>
            <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 22 }}>
              {e.puntos.map((p, i) => {
                const q = interpolate(frame, [48 + i * 7, 58 + i * 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
                return (
                  <div key={p} style={{ display: "flex", alignItems: "center", gap: 20, fontFamily: estilo.sans, fontWeight: 700, fontSize: 40, color: TINTA, opacity: q, transform: `translateX(${(1 - q) * 40}px)` }}>
                    <span style={{ width: 46, height: 46, borderRadius: 23, background: "#1F9D55", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>✓</span>
                    {p}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 180, left: 60, width: 170, height: 170, borderRadius: 85, background: ROJO, color: "white", fontFamily: COND, fontSize: 120, lineHeight: "170px", textAlign: "center", boxShadow: `8px 8px 0 ${TINTA}`, transform: `scale(${2.6 - num * 1.6}) rotate(${(1 - num) * -30}deg)`, opacity: Math.min(1, num * 3), zIndex: 6 }}>
        {e.numero}
      </div>
      <Michi pose={e.pose} />
    </>
  );
};

const Buscador: React.FC<{ e: Extract<EscenaViral, { tipo: "buscador" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = muelle(frame, fps, 0, 15, 150);
  const n = Math.max(0, Math.floor((frame - 12) * 0.7));
  return (
    <>
      <div style={{ position: "absolute", top: 280, left: 90, width: 900, transform: `translateY(${(1 - entra) * 600}px)`, opacity: entra }}>
        <div style={{ textAlign: "center", fontFamily: estilo.serif, fontWeight: 700, fontSize: 80, color: TINTA, marginBottom: 40 }}>{e.sitio}</div>
        <div style={{ background: "white", borderRadius: 60, padding: "30px 44px", fontFamily: estilo.sans, fontSize: 48, boxShadow: "0 20px 40px rgba(0,0,0,0.12)", display: "flex", gap: 24 }}>
          <span style={{ opacity: 0.4 }}>⌕</span>
          <span>
            {e.busqueda.slice(0, n)}
            <span style={{ opacity: Math.floor(frame / 8) % 2 ? 1 : 0 }}>|</span>
          </span>
        </div>
        <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 20 }}>
          {e.resultados.map((r, i) => {
            const q = interpolate(frame, [30 + i * 6, 40 + i * 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
            return (
              <div key={r} style={{ background: "white", borderRadius: 26, padding: "26px 34px", display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: estilo.sans, fontWeight: 800, fontSize: 42, opacity: q, transform: `translateY(${(1 - q) * 40}px)`, boxShadow: "0 10px 24px rgba(0,0,0,0.08)" }}>
                {r}
                <span style={{ fontFamily: COND, fontSize: 34, color: "#1F9D55" }}>CÓDIGO ABIERTO</span>
              </div>
            );
          })}
        </div>
      </div>
      <Michi pose={e.pose} />
    </>
  );
};


// ---------- escenas de "te pueden multar" ----------

const Alerta: React.FC<{ e: Extract<EscenaViral, { tipo: "alerta" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const web = muelle(frame, fps, 0, 15, 150);
  const carta = muelle(frame, fps, 30, 12, 170);
  const temblor = frame > 30 && frame < 44 ? Math.sin(frame * 2.7) * 8 : 0;
  return (
    <>
      <div style={{ position: "absolute", top: 250, left: 90, width: 900, height: 760, borderRadius: 30, background: "white", overflow: "hidden", boxShadow: "0 40px 80px rgba(0,0,0,0.2)", transform: `translateY(${(1 - web) * 600}px) translateX(${temblor}px)` }}>
        <div style={{ height: 60, background: "#F3F2EF", display: "flex", alignItems: "center", gap: 10, padding: "0 22px" }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
          ))}
          <div style={{ marginLeft: 16, flex: 1, height: 34, borderRadius: 10, background: "white", fontFamily: estilo.sans, fontSize: 22, lineHeight: "34px", paddingLeft: 16, color: "#777" }}>{e.web}</div>
        </div>
        <div style={{ height: 700, background: "linear-gradient(160deg,#F7E8FF,#E3F0FF 60%,#FFF4E3)", padding: 60 }}>
          <div style={{ fontFamily: estilo.sans, fontWeight: 900, fontSize: 84, lineHeight: 1, color: TINTA }}>Mi web nueva</div>
          <div style={{ fontFamily: estilo.sans, fontSize: 36, color: "#555", marginTop: 20 }}>hecha con IA en una tarde ✨</div>
          <div style={{ marginTop: 40, display: "inline-block", background: TINTA, color: "white", fontFamily: estilo.sans, fontWeight: 800, fontSize: 32, borderRadius: 40, padding: "18px 40px" }}>Comprar ahora</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 430, left: 170, width: 740, background: "#FFFDF7", borderRadius: 10, padding: 46, boxShadow: "0 40px 80px rgba(0,0,0,0.3)", transform: `translateY(${(1 - carta) * 1400}px) rotate(${-4 + (1 - carta) * 20}deg)`, borderTop: `16px solid ${ROJO}` }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 26, color: "#888" }}>NOTIFICACIÓN</div>
        <div style={{ fontFamily: COND, fontSize: 110, color: ROJO, lineHeight: 1, marginTop: 10 }}>SANCIÓN</div>
        <div style={{ fontFamily: estilo.sans, fontSize: 34, color: TINTA, marginTop: 20, lineHeight: 1.35 }}>Su sitio web incumple la normativa europea de protección de datos.</div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ height: 14, background: "#E9E4DA", borderRadius: 7, marginTop: 20, width: `${92 - i * 18}%` }} />
        ))}
      </div>
      <Michi pose={e.pose} />
    </>
  );
};

const Multa: React.FC<{ e: Extract<EscenaViral, { tipo: "multa" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { durationInFrames } = useVideoConfig();
  const entra = muelle(frame, fps, 0, 15, 150);
  const num = muelle(frame, fps, 4, 9, 260);
  const cuenta = interpolate(frame, [10, 34], [0, e.cantidad], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
  const arreglo = muelle(frame, fps, 52, 12, 180);
  void durationInFrames;
  return (
    <>
      <div style={{ position: "absolute", top: 260, left: 110, width: 860, borderRadius: 36, background: "white", padding: 54, boxShadow: "0 40px 80px rgba(0,0,0,0.18)", transform: `translateY(${(1 - entra) * 700}px) rotate(${(1 - entra) * -6}deg)` }}>
        <div style={{ fontFamily: COND, fontSize: 46, color: "#888", textTransform: "uppercase", marginLeft: 96 }}>{e.tema}</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 6 }}>
          {e.hasta && <span style={{ fontFamily: COND, fontSize: 60, color: ROJO }}>HASTA</span>}
          <span style={{ fontFamily: COND, fontSize: 190, lineHeight: 1, color: ROJO, fontVariantNumeric: "tabular-nums" }}>{Math.round(cuenta).toLocaleString("es-ES")} €</span>
        </div>
        <div style={{ fontFamily: estilo.sans, fontSize: 36, lineHeight: 1.35, color: TINTA, marginTop: 18 }}>{e.motivo}</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, color: "#999", marginTop: 16 }}>{e.fuente}</div>
        <div style={{ marginTop: 34, display: "flex", alignItems: "center", gap: 20, background: "#E7F6EE", borderRadius: 22, padding: "22px 26px", opacity: arreglo, transform: `translateY(${(1 - arreglo) * 40}px)` }}>
          <span style={{ width: 54, height: 54, borderRadius: 27, background: "#1F9D55", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, flexShrink: 0 }}>✓</span>
          <span style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 36, color: "#14532D" }}>{e.arreglo}</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 180, left: 50, width: 170, height: 170, borderRadius: 85, background: ROJO, color: "white", fontFamily: COND, fontSize: 120, lineHeight: "170px", textAlign: "center", boxShadow: `8px 8px 0 ${TINTA}`, transform: `scale(${2.6 - num * 1.6}) rotate(${(1 - num) * -30}deg)`, opacity: Math.min(1, num * 3), zIndex: 6 }}>
        {e.numero}
      </div>
      <Michi pose={e.pose} />
    </>
  );
};

const Prompt: React.FC<{ e: Extract<EscenaViral, { tipo: "prompt" }> }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = muelle(frame, fps, 0, 15, 150);
  const n = Math.max(0, Math.floor((frame - 10) * 2.2));
  return (
    <>
      <div style={{ position: "absolute", top: 300, left: 90, width: 900, borderRadius: 36, background: "white", padding: 50, boxShadow: "0 40px 80px rgba(0,0,0,0.18)", transform: `translateY(${(1 - entra) * 700}px)` }}>
        <div style={{ fontFamily: estilo.serif, fontSize: 52, color: TINTA }}>
          <span style={{ color: "#D97757" }}>✻</span> ¿En qué te ayudo?
        </div>
        <div style={{ marginTop: 34, border: "3px solid #E6E3DD", borderRadius: 24, padding: 34, minHeight: 300, fontFamily: estilo.sans, fontSize: 40, lineHeight: 1.4, color: TINTA }}>
          {e.prompt.slice(0, n)}
          <span style={{ opacity: Math.floor(frame / 8) % 2 ? 1 : 0 }}>|</span>
        </div>
        <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
          <span style={{ width: 70, height: 70, borderRadius: 18, background: "#D97757", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>↑</span>
        </div>
      </div>
      <Michi pose={e.pose} />
    </>
  );
};

/** Barrido entre escenas: entra deslizando desde la derecha con desenfoque y sale hacia la izquierda. */
const Barrido: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const frame = useCurrentFrame();
  const entra = interpolate(frame, [0, 7], [1, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const sale = interpolate(frame, [frames - 6, frames], [0, 1], { extrapolateLeft: "clamp", easing: Easing.in(Easing.cubic) });
  const x = entra * 1080 - sale * 1080;
  const blur = (entra + sale) * 26;
  // Cámara viva: zoom lento y pequeña deriva durante toda la escena.
  const z = interpolate(frame, [0, frames], [1, 1.05]);
  const deriva = Math.sin(frame / 40) * 8;
  return <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${z}) translateY(${deriva}px)`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined }}>{children}</AbsoluteFill>;
};

export const Viral: React.FC<ViralProps> = ({ escenas, voz, musica }) => {
  const { fps } = useVideoConfig();
  let desde = 0;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: "hidden" }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(20,20,20,0.12) 1.5px, transparent 1.5px)", backgroundSize: "24px 24px", opacity: 0.55 }} />
      {escenas.map((e, i) => {
        const dur = Math.round(e.segundos * fps);
        const nodo = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <Barrido frames={dur}>
              {e.tipo === "gancho" && <Gancho e={e} />}
              {e.tipo === "lista" && <Lista e={e} />}
              {e.tipo === "paso" && (
                <>
                  <Navegador captura={e.captura} ancho={e.ancho} alto={e.alto} zona={e.zona} frames={dur} />
                  <Numero n={e.numero} nombre={e.nombre} />
                  <Michi pose={e.pose} />
                </>
              )}
              {e.tipo === "cierre" && <Cierre e={e} />}
              {e.tipo === "recibo" && <Recibo e={e} />}
              {e.tipo === "cambio" && <Cambio e={e} />}
              {e.tipo === "buscador" && <Buscador e={e} />}
              {e.tipo === "alerta" && <Alerta e={e} />}
              {e.tipo === "multa" && <Multa e={e} />}
              {e.tipo === "prompt" && <Prompt e={e} />}
            </Barrido>
            <Subtitulos texto={e.texto} frames={dur} tiempos={e.palabras} />
            {e.voz && <Audio src={staticFile(e.voz)} />}
            {/* Efectos de sonido */}
            {i > 0 && <Audio src={staticFile("sfx/whoosh.wav")} volume={0.5} />}
            {e.tipo === "gancho" && (
              <Sequence from={8}>
                <Audio src={staticFile("sfx/error.wav")} volume={0.35} />
              </Sequence>
            )}
            {e.tipo === "lista" &&
              e.capturas.map((_, k) => (
                <Sequence key={k} from={4 + k * 6}>
                  <Audio src={staticFile("sfx/pop.wav")} volume={0.5} />
                </Sequence>
              ))}
            {e.tipo === "paso" && (
              <>
                <Sequence from={8}>
                  <Audio src={staticFile("sfx/golpe.wav")} volume={0.7} />
                </Sequence>
                <Sequence from={Math.round(dur * 0.42)}>
                  <Audio src={staticFile("sfx/click.wav")} volume={0.6} />
                </Sequence>
              </>
            )}
            {e.tipo === "alerta" && (
              <Sequence from={30}>
                <Audio src={staticFile("sfx/error.wav")} volume={0.3} />
              </Sequence>
            )}
            {e.tipo === "multa" && (
              <>
                <Sequence from={4}>
                  <Audio src={staticFile("sfx/golpe.wav")} volume={0.6} />
                </Sequence>
                <Sequence from={52}>
                  <Audio src={staticFile("sfx/ding.wav")} volume={0.35} />
                </Sequence>
              </>
            )}
            {e.tipo === "recibo" && (
              <Sequence from={34}>
                <Audio src={staticFile("sfx/golpe.wav")} volume={0.7} />
              </Sequence>
            )}
            {e.tipo === "cambio" && (
              <>
                <Sequence from={4}>
                  <Audio src={staticFile("sfx/golpe.wav")} volume={0.6} />
                </Sequence>
                <Sequence from={26}>
                  <Audio src={staticFile("sfx/whoosh.wav")} volume={0.45} />
                </Sequence>
                <Sequence from={42}>
                  <Audio src={staticFile("sfx/ding.wav")} volume={0.4} />
                </Sequence>
              </>
            )}
            {e.tipo === "cierre" && (
              <Sequence from={4}>
                <Audio src={staticFile("sfx/ding.wav")} volume={0.5} />
              </Sequence>
            )}
          </Sequence>
        );
        desde += dur;
        return nodo;
      })}
      {voz && <Audio src={staticFile(voz)} />}
      {musica && <Audio src={staticFile(musica)} loop volume={escenas.some((e) => e.voz) || voz ? 0.13 : 0.3} />}
    </AbsoluteFill>
  );
};
