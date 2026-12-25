import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/oswald/700.css";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { estilo } from "./estilo";

/**
 * Formato "7 pasos" (recreación del vídeo de 2,4 M de @martivegara.yt):
 * frase de voz arriba (palabra a palabra), título condensado con una palabra en rojo,
 * número del paso, una tarjeta de interfaz animada y el Michi abajo a la derecha.
 * En los textos, *así* marca la palabra en rojo.
 */
type Tarjeta =
  | { tipo: "gancho"; video: string; polaroid1: string; polaroid2: string }
  | { tipo: "mapa"; pasos: string[]; hasta: number }
  | { tipo: "app" }
  | { tipo: "navegador"; tachado: boolean }
  | { tipo: "carpeta"; nombre: string; llena: boolean }
  | { tipo: "sesion"; carpeta?: string; archivos?: string[] }
  | { tipo: "prompt"; texto: string }
  | { tipo: "instalando" }
  | { tipo: "linea"; texto: string }
  | { tipo: "hace"; video: string; marcados: number }
  | { tipo: "antesdespues"; video: string }
  | { tipo: "monetiza"; canal: string }
  | { tipo: "partners" }
  | { tipo: "resumen"; pasos: string[] }
  | { tipo: "cierre"; palabra: string };

export type Escena = {
  segundos: number;
  etiqueta: string;
  frase: string;
  sobreTitulo?: string;
  titulo?: string;
  numero?: number;
  tarjeta: Tarjeta;
};
export type PasosProps = { escenas: Escena[] };

const MONO = "'JetBrains Mono', monospace";
const COND = "Oswald, 'Arial Narrow', sans-serif";
const ROJO = estilo.acento;
const TINTA = estilo.tinta;
const FONDO = "#ECEAE4";

const muelle = (f: number, fps: number, d = 0, damping = 13, stiffness = 170) =>
  spring({ frame: f - d, fps, config: { damping, stiffness } });

/** Separa "Crea una *carpeta*" en trozos normales y en rojo. */
const trozos = (t: string) => t.split("*").map((s, i) => ({ s, rojo: i % 2 === 1 })).filter((x) => x.s);

// ---------- piezas comunes ----------

const Caja: React.FC<{ style?: React.CSSProperties; children: React.ReactNode; oscura?: boolean }> = ({ style, children, oscura }) => (
  <div
    style={{
      position: "absolute",
      background: oscura ? "#1C1B1A" : "white",
      color: oscura ? "white" : TINTA,
      borderRadius: 26,
      boxShadow: "0 22px 50px rgba(0,0,0,0.16), 0 3px 8px rgba(0,0,0,0.08)",
      overflow: "hidden",
      ...style,
    }}
  >
    {children}
  </div>
);

const Ventana: React.FC<{ style?: React.CSSProperties; children: React.ReactNode; barra?: React.ReactNode }> = ({ style, children, barra }) => (
  <Caja style={style}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 22px", borderBottom: "2px solid #EEE" }}>
      {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
        <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />
      ))}
      <div style={{ marginLeft: 14, fontFamily: estilo.sans, fontWeight: 600, fontSize: 26 }}>{barra}</div>
    </div>
    {children}
  </Caja>
);

const Sello: React.FC<{ texto: string; style: React.CSSProperties; aparece: number; giro?: number }> = ({ texto, style, aparece, giro = -8 }) => (
  <div
    style={{
      position: "absolute",
      fontFamily: COND,
      fontSize: 56,
      color: ROJO,
      border: `6px solid ${ROJO}`,
      borderRadius: 14,
      padding: "4px 22px",
      textTransform: "uppercase",
      transform: `rotate(${giro}deg) scale(${2.2 - aparece * 1.2})`,
      opacity: aparece,
      background: "rgba(236,234,228,0.85)",
      ...style,
    }}
  >
    {texto}
  </div>
);

const Check: React.FC<{ on: number; size?: number }> = ({ on, size = 44 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      border: `3px solid ${on > 0.5 ? ROJO : "#CCC"}`,
      background: on > 0.5 ? ROJO : "white",
      color: "white",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: size * 0.6,
      fontWeight: 900,
      transform: `scale(${0.8 + on * 0.2})`,
      flexShrink: 0,
    }}
  >
    {on > 0.5 ? "✓" : ""}
  </div>
);

const Telefono: React.FC<{ src: string; style: React.CSSProperties; children?: React.ReactNode }> = ({ src, style, children }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", borderRadius: 60, background: "#111", padding: 14, boxShadow: "0 30px 60px rgba(0,0,0,0.3)", ...style }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 48, overflow: "hidden", position: "relative", background: "#222" }}>
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.05 + frame * 0.0015})` }} />
        <div style={{ position: "absolute", top: 14, left: "50%", width: 130, height: 34, marginLeft: -65, borderRadius: 20, background: "#000" }} />
        {children}
      </div>
    </div>
  );
};

// ---------- tarjetas ----------

const TarjetaVista: React.FC<{ t: Tarjeta; f: number; fps: number }> = ({ t, f, fps }) => {
  const a = muelle(f, fps, 8, 15, 140);
  const entra: React.CSSProperties = { transform: `translateY(${(1 - a) * 220}px) scale(${0.9 + a * 0.1})`, opacity: Math.min(1, a * 1.4) };

  switch (t.tipo) {
    case "gancho": {
      const p1 = muelle(f, fps, 4, 12);
      const p2 = muelle(f, fps, 12, 12);
      const como = muelle(f, fps, 70, 9, 200);
      return (
        <>
          <div style={{ position: "absolute", top: 560, left: 40, width: 300, padding: 16, paddingBottom: 70, background: "white", boxShadow: "0 16px 40px rgba(0,0,0,0.18)", transform: `rotate(${-9 * p1}deg) translateX(${(1 - p1) * -400}px)` }}>
            <Img src={staticFile(t.polaroid1)} style={{ width: "100%", height: 300, objectFit: "cover" }} />
            <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, textAlign: "center", fontFamily: estilo.serif, fontStyle: "italic", fontSize: 38 }}>primer vídeo</div>
          </div>
          <div style={{ position: "absolute", top: 620, right: 40, width: 300, padding: 16, paddingBottom: 70, background: "white", boxShadow: "0 16px 40px rgba(0,0,0,0.18)", transform: `rotate(${8 * p2}deg) translateX(${(1 - p2) * 400}px)` }}>
            <Img src={staticFile(t.polaroid2)} style={{ width: "100%", height: 300, objectFit: "cover" }} />
            <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, textAlign: "center", fontFamily: estilo.serif, fontStyle: "italic", fontSize: 38 }}>1 millón</div>
          </div>
          <div style={entra}>
            <Telefono src={t.video} style={{ top: 420, left: 315, width: 450, height: 900 }}>
              <div style={{ position: "absolute", right: 22, bottom: 160, display: "flex", flexDirection: "column", gap: 26, color: "white", fontSize: 50 }}>
                <span>♥</span>
                <span>💬</span>
                <span>➤</span>
              </div>
            </Telefono>
          </div>
          <div style={{ position: "absolute", top: 450, left: 330, fontFamily: estilo.sans, fontWeight: 800, fontSize: 30, background: "white", borderRadius: 30, padding: "10px 22px", opacity: como, transform: `rotate(-4deg)` }}>
            hecho con <span style={{ fontFamily: estilo.serif, fontStyle: "italic", color: ROJO }}>Claude</span>
          </div>
          <Sello texto="¿Cómo?" style={{ top: 780, left: 300, fontSize: 120 }} aparece={como} giro={-12} />
        </>
      );
    }
    case "mapa": {
      return (
        <div style={{ position: "absolute", top: 640, left: 70, right: 70, display: "flex", flexWrap: "wrap", gap: 22 }}>
          {t.pasos.slice(0, t.hasta).map((p, i) => {
            const s = muelle(f, fps, 8 + i * 5, 12);
            const [nombre, sub] = p.split("|");
            return (
              <div key={i} style={{ width: 455, display: "flex", alignItems: "center", gap: 18, background: "white", borderRadius: 18, padding: "16px 18px", boxShadow: "0 10px 26px rgba(0,0,0,0.1)", transform: `scale(${s})`, opacity: s }}>
                <div style={{ width: 62, height: 62, borderRadius: 12, background: TINTA, color: "white", fontFamily: COND, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
                <div>
                  <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 34 }}>{nombre}</div>
                  <div style={{ fontFamily: MONO, fontSize: 20, opacity: 0.5 }}>{`// ${sub}`}</div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    case "app": {
      const b = muelle(f, fps, 30, 9);
      return (
        <div style={{ ...entra, position: "absolute", top: 680, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ width: 280, height: 280, borderRadius: 66, background: "#D97757", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 24px 50px rgba(0,0,0,0.2)", fontSize: 190, color: "white" }}>✻</div>
          <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 36, background: TINTA, color: "white", borderRadius: 40, padding: "16px 40px", transform: `scale(${1 + Math.sin(b * Math.PI) * 0.15})` }}>↓ Descargar</div>
        </div>
      );
    }
    case "navegador": {
      const x = muelle(f, fps, 25, 9, 220);
      return (
        <div style={entra}>
          <Ventana style={{ top: 640, left: 90, width: 900, height: 470 }}>
            <div style={{ display: "flex", height: "100%" }}>
              <div style={{ width: 230, padding: 26, borderRight: "2px solid #EEE", fontFamily: estilo.sans, fontWeight: 600, fontSize: 32, display: "flex", flexDirection: "column", gap: 22 }}>
                <span>Chat</span>
                <span style={{ border: t.tachado ? `3px solid ${ROJO}` : "none", borderRadius: 10, padding: "2px 10px", marginLeft: -12 }}>Code</span>
                <span>Proyectos</span>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
                <div style={{ fontFamily: estilo.serif, fontSize: 44 }}>
                  <span style={{ color: "#D97757" }}>✻</span> Hola, ¿empezamos?
                </div>
                <div style={{ width: 500, border: "2px solid #DDD", borderRadius: 16, padding: "16px 20px", fontFamily: estilo.sans, fontSize: 26, color: "#999" }}>Escribe a Claude…</div>
              </div>
            </div>
          </Ventana>
          <Caja style={{ top: 1150, left: 60, width: 440, height: 200 }}>
            <div style={{ padding: "16px 20px", fontFamily: estilo.sans, fontWeight: 600, fontSize: 24, background: "#F2F2F2" }}>🌐 claude.ai</div>
          </Caja>
          {t.tachado && (
            <div style={{ position: "absolute", top: 1110, left: 170, width: 220, height: 220, borderRadius: 110, border: `22px solid ${ROJO}`, transform: `scale(${x})`, opacity: x }}>
              <div style={{ position: "absolute", top: 78, left: -14, width: 210, height: 22, background: ROJO, transform: "rotate(-45deg)" }} />
            </div>
          )}
          {t.tachado && (
            <div style={{ position: "absolute", top: 610, left: 940, width: 90, height: 90, borderRadius: 45, background: ROJO, color: "white", fontSize: 56, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${x})` }}>✓</div>
          )}
        </div>
      );
    }
    case "carpeta": {
      const n = muelle(f, fps, 30, 12);
      const vids = muelle(f, fps, 40, 11);
      return (
        <div style={entra}>
          <Caja style={{ top: 640, left: 70, width: 940, height: 560, background: "linear-gradient(135deg,#C9B7F5,#F3C6D6 60%,#F6D7B5)" }}>
            <div style={{ display: "flex", gap: 30, padding: "14px 24px", background: "rgba(255,255,255,0.7)", fontFamily: estilo.sans, fontWeight: 600, fontSize: 26 }}>
              <b> Finder</b>
              <span>Archivo</span>
              <span>Edición</span>
              <span>Ver</span>
            </div>
            <div style={{ position: "absolute", top: 160, left: 300, textAlign: "center" }}>
              <svg width="240" height="190" viewBox="0 0 150 118">
                <path d="M6 20 Q6 8 18 8 H58 L72 22 H132 Q144 22 144 34 V104 Q144 112 136 112 H14 Q6 112 6 104 Z" fill="#5FA8F5" />
                <path d="M6 40 H144 V104 Q144 112 136 112 H14 Q6 112 6 104 Z" fill="#7DBBF8" />
              </svg>
              <div
                style={{
                  marginTop: 10,
                  fontFamily: estilo.sans,
                  fontWeight: 600,
                  fontSize: 34,
                  color: n > 0.5 ? "white" : TINTA,
                  background: n > 0.5 ? (t.llena ? "transparent" : "#2F6FE0") : "#2F6FE0",
                  borderRadius: 8,
                  padding: "2px 12px",
                }}
              >
                {n > 0.5 ? t.nombre : "carpeta sin título"}
              </div>
            </div>
            {t.llena &&
              [0, 1, 2].map((i) => (
                <div key={i} style={{ position: "absolute", top: 90 + i * 40, left: 600 + i * 70, width: 170, height: 300, borderRadius: 20, overflow: "hidden", border: "5px solid #111", transform: `rotate(${(i - 1) * 8}deg) translateY(${(1 - vids) * -600}px)` }}>
                  <Img src={staticFile(i === 1 ? "t01-pasos/isla.png" : "t01-pasos/mundo.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              ))}
          </Caja>
          {!t.llena && (
            <Caja style={{ top: 1230, left: 70, padding: "18px 28px" }}>
              <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 30 }}>clic derecho</div>
              <div style={{ fontFamily: estilo.sans, fontSize: 26, opacity: 0.6 }}>→ Nueva carpeta</div>
            </Caja>
          )}
        </div>
      );
    }
    case "sesion": {
      const c = muelle(f, fps, 30, 12);
      const items = ["Nuevo chat", "Local", "Carpeta"];
      const hechos = t.archivos ? 3 : t.carpeta ? 3 : 2;
      return (
        <div style={entra}>
          <Ventana style={{ top: 640, left: 70, width: 940, height: 520 }}>
            <div style={{ display: "flex", height: "100%" }}>
              <div style={{ width: 200, padding: 22, borderRight: "2px solid #EEE", fontFamily: estilo.sans, fontWeight: 600, fontSize: 28, display: "flex", flexDirection: "column", gap: 20 }}>
                <span style={{ color: ROJO, border: `3px solid ${ROJO}`, borderRadius: 10, padding: "2px 10px" }}>⊕ Nuevo</span>
                <span>Chat</span>
                <span style={{ border: `3px solid ${ROJO}`, borderRadius: 10, padding: "2px 10px" }}>Code</span>
              </div>
              <div style={{ flex: 1, padding: 34, fontFamily: estilo.sans, fontSize: 30 }}>
                <div style={{ fontWeight: 800, fontSize: 38, marginBottom: 30 }}>Nueva sesión</div>
                <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 26 }}>
                  <span style={{ width: 150, opacity: 0.6 }}>Entorno</span>
                  <span style={{ border: `3px solid ${ROJO}`, borderRadius: 12, padding: "6px 16px", fontWeight: 700 }}>⌂ Local ▾</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                  <span style={{ width: 150, opacity: 0.6 }}>Carpeta</span>
                  {t.carpeta ? (
                    <span style={{ border: `3px solid ${ROJO}`, borderRadius: 12, padding: "6px 16px", fontWeight: 700, transform: `scale(${0.8 + c * 0.2})` }}>📁 {t.carpeta}</span>
                  ) : (
                    <span style={{ border: "2px solid #DDD", borderRadius: 12, padding: "6px 16px", color: "#AAA" }}>Elegir carpeta…</span>
                  )}
                </div>
                {t.archivos && (
                  <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 12, fontFamily: MONO, fontSize: 26 }}>
                    {t.archivos.map((x, i) => (
                      <span key={x} style={{ opacity: muelle(f, fps, 20 + i * 6) }}>{x}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Ventana>
          <Caja style={{ top: 1200, left: 60, padding: "22px 30px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontFamily: MONO, fontSize: 20, opacity: 0.5 }}>PASO 3</div>
            {items.map((x, i) => (
              <div key={x} style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: COND, fontSize: 40, textTransform: "uppercase" }}>
                <Check on={i < hechos ? 1 : 0} size={40} /> {x}
              </div>
            ))}
          </Caja>
        </div>
      );
    }
    case "prompt": {
      const pega = muelle(f, fps, 20, 12);
      const badge = muelle(f, fps, 40, 9, 200);
      return (
        <div style={entra}>
          <Caja style={{ top: 650, left: 70, width: 940, padding: 34 }}>
            <div style={{ fontFamily: estilo.sans, fontSize: 30, lineHeight: 1.45, opacity: pega }}>{t.texto}</div>
            <div style={{ marginTop: 26, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: estilo.sans, fontSize: 24, background: "#F1F1F1", borderRadius: 10, padding: "6px 14px" }}>📋 Pegado · 48 líneas</span>
              <span style={{ width: 54, height: 54, borderRadius: 12, background: "#D97757", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>↑</span>
            </div>
          </Caja>
          <div style={{ position: "absolute", top: 1100, right: 80, background: ROJO, color: "white", fontFamily: COND, fontSize: 62, padding: "10px 26px", borderRadius: 10, transform: `rotate(-3deg) scale(${badge})`, textAlign: "center", lineHeight: 1 }}>
            PROMPT GRATIS
            <div style={{ fontFamily: MONO, fontSize: 22, marginTop: 6 }}>// comenta PROMPT</div>
          </div>
        </div>
      );
    }
    case "instalando": {
      const filas = ["Animar", "Voz", "Montar"];
      return (
        <div style={entra}>
          <Caja oscura style={{ top: 650, left: 90, width: 900, padding: 40 }}>
            <div style={{ fontFamily: estilo.sans, fontWeight: 700, fontSize: 32, marginBottom: 34, opacity: 0.85 }}>⚙ Revisando tu ordenador…</div>
            {filas.map((x, i) => {
              const p = interpolate(f, [15 + i * 10, 80 + i * 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
              return (
                <div key={x} style={{ display: "flex", alignItems: "center", gap: 26, marginBottom: 30 }}>
                  <span style={{ width: 200, fontFamily: estilo.sans, fontWeight: 800, fontSize: 40 }}>{x}</span>
                  <div style={{ flex: 1, height: 16, borderRadius: 8, background: "#3A3836" }}>
                    <div style={{ width: `${p * 100}%`, height: "100%", borderRadius: 8, background: ROJO }} />
                  </div>
                  <Check on={p >= 1 ? 1 : 0} size={46} />
                </div>
              );
            })}
          </Caja>
          <Sello texto="Automático" style={{ top: 1180, left: 110 }} aparece={muelle(f, fps, 60, 9, 200)} />
        </div>
      );
    }
    case "linea": {
      const n = Math.max(0, Math.floor((f - 14) * 0.9));
      const palabras = t.texto.split(" ").length;
      const sello = muelle(f, fps, 14 + t.texto.length / 0.9, 9, 200);
      return (
        <div style={entra}>
          <Caja style={{ top: 680, left: 90, width: 900, height: 230, padding: 34 }}>
            <div style={{ fontFamily: estilo.sans, fontWeight: 700, fontSize: 40, lineHeight: 1.3 }}>
              {n === 0 ? <span style={{ color: "#AAA", fontWeight: 400 }}>¿De qué va tu vídeo?</span> : t.texto.slice(0, n)}
              <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0 }}>|</span>
            </div>
            <span style={{ position: "absolute", right: 26, bottom: 26, width: 54, height: 54, borderRadius: 12, background: "#D97757", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>↑</span>
          </Caja>
          <Sello texto="1 línea" style={{ top: 950, right: 120 }} aparece={sello} giro={6} />
          <div style={{ position: "absolute", top: 1080, left: 110, fontFamily: COND, color: ROJO, textAlign: "center", lineHeight: 0.9, opacity: sello }}>
            <div style={{ fontSize: 150 }}>{palabras}</div>
            <div style={{ fontSize: 40 }}>PALABRAS</div>
          </div>
        </div>
      );
    }
    case "hace": {
      const filas = ["Guion", "Voz", "Escenas", "Subtítulos", "Revisión"];
      return (
        <div style={entra}>
          <Telefono src={t.video} style={{ top: 640, left: 70, width: 380, height: 760 }} />
          <Caja style={{ top: 680, left: 490, width: 520, padding: 34 }}>
            <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 36, marginBottom: 24 }}>Tu vídeo</div>
            {filas.map((x, i) => {
              const on = interpolate(f, [10 + i * 14, 14 + i * 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
              return (
                <div key={x} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, fontFamily: estilo.sans, fontWeight: 700, fontSize: 34 }}>
                  {x} <Check on={i < t.marcados ? on : 0} />
                </div>
              );
            })}
          </Caja>
        </div>
      );
    }
    case "antesdespues": {
      const d = muelle(f, fps, 28, 12);
      return (
        <>
          <div style={entra}>
            <Caja style={{ top: 680, left: 70, width: 420, height: 460, padding: 30, transform: "rotate(-4deg)" }}>
              <div style={{ fontFamily: COND, fontSize: 30, background: "#999", color: "white", display: "inline-block", padding: "2px 16px", borderRadius: 6 }}>ANTES</div>
              <div style={{ fontFamily: estilo.sans, fontSize: 34, marginTop: 30, opacity: 0.6 }}>Paso 1: abre tu canal</div>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ height: 14, background: "#E6E6E6", borderRadius: 7, marginTop: 22, width: `${90 - i * 20}%` }} />
              ))}
            </Caja>
            <Sello texto="Aburrido" style={{ top: 1060, left: 110, fontSize: 50 }} aparece={muelle(f, fps, 16, 9, 200)} />
          </div>
          <div style={{ position: "absolute", top: 640, left: 560, width: 440, height: 600, borderRadius: 26, overflow: "hidden", border: `6px solid ${ROJO}`, transform: `rotate(${4 * d}deg) translateX(${(1 - d) * 600}px)`, boxShadow: "0 20px 40px rgba(0,0,0,0.2)" }}>
            <Img src={staticFile(t.video)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", fontFamily: COND, fontSize: 34, background: ROJO, color: "white", padding: "2px 20px", borderRadius: "0 0 10px 10px" }}>DESPUÉS</div>
          </div>
          <div style={{ position: "absolute", top: 1290, left: 70, fontFamily: estilo.sans, fontWeight: 800, fontSize: 38, background: TINTA, color: "white", borderRadius: 16, padding: "14px 26px", opacity: muelle(f, fps, 22) }}>
            hazlo más visual
          </div>
        </>
      );
    }
    case "monetiza": {
      const dias = muelle(f, fps, 30, 12);
      return (
        <div style={entra}>
          <Caja style={{ top: 650, left: 70, width: 940, height: 560 }}>
            <div style={{ height: 150, background: "linear-gradient(90deg,#1E5F74,#4FA3A5)" }} />
            <div style={{ position: "absolute", top: 110, right: 40, background: ROJO, color: "white", fontFamily: COND, fontSize: 40, padding: "6px 22px", borderRadius: 24, transform: `rotate(5deg) scale(${dias})` }}>1 NICHO</div>
            <div style={{ padding: 30, display: "flex", alignItems: "center", gap: 22 }}>
              <div style={{ width: 90, height: 90, borderRadius: 45, overflow: "hidden" }}>
                <Img src={staticFile("michi/senalando.png")} style={{ width: "100%", background: FONDO }} />
              </div>
              <div>
                <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 40 }}>{t.canal}</div>
                <div style={{ fontFamily: estilo.sans, fontSize: 26, opacity: 0.5 }}>1 vídeo al día</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 20, padding: "0 30px" }}>
              {["Día 1", "Día 2", "Día 3"].map((x, i) => (
                <div key={x} style={{ width: 260, height: 160, borderRadius: 16, overflow: "hidden", position: "relative", transform: `scale(${muelle(f, fps, 34 + i * 6)})` }}>
                  <Img src={staticFile(i % 2 ? "t01-pasos/isla.png" : "t01-pasos/mundo.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  <span style={{ position: "absolute", left: 10, bottom: 8, fontFamily: COND, fontSize: 28, color: "white", textShadow: "0 2px 6px #000" }}>{x}</span>
                </div>
              ))}
            </div>
          </Caja>
        </div>
      );
    }
    case "partners": {
      const b = muelle(f, fps, 30, 10);
      return (
        <div style={entra}>
          <div style={{ position: "absolute", top: 640, left: 70, display: "flex", gap: 18 }}>
            {["suscriptores", "visualizaciones"].map((x, i) => (
              <span key={x} style={{ fontFamily: estilo.sans, fontWeight: 700, fontSize: 30, background: "white", borderRadius: 30, padding: "10px 22px", boxShadow: "0 8px 20px rgba(0,0,0,0.08)", opacity: muelle(f, fps, 10 + i * 8) }}>
                <span style={{ color: "#2BA84A" }}>●</span> {x}
              </span>
            ))}
          </div>
          <Caja style={{ top: 760, left: 70, width: 940, padding: 40 }}>
            <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 32 }}><span style={{ color: ROJO }}>▶</span> Studio</div>
            <div style={{ fontFamily: estilo.sans, fontSize: 28, opacity: 0.6, marginTop: 22 }}>Programa de Partners de YouTube</div>
            <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 48, marginTop: 10 }}>Ya puedes monetizar tu canal</div>
            <div style={{ marginTop: 26, display: "inline-block", background: ROJO, color: "white", fontFamily: estilo.sans, fontWeight: 800, fontSize: 32, borderRadius: 30, padding: "12px 34px", transform: `scale(${1 + Math.sin(b * Math.PI) * 0.12})` }}>Empezar</div>
          </Caja>
        </div>
      );
    }
    case "resumen": {
      return (
        <div style={{ position: "absolute", top: 600, left: 70, right: 70, display: "flex", flexWrap: "wrap", gap: 20 }}>
          {t.pasos.map((p, i) => {
            const s = muelle(f, fps, 4 + i * 4, 12);
            const [nombre, sub] = p.split("|");
            const ultimo = i === t.pasos.length - 1;
            return (
              <div key={i} style={{ width: ultimo ? 940 : 460, display: "flex", alignItems: "center", gap: 18, background: "white", border: ultimo ? `4px solid ${ROJO}` : "none", borderRadius: 18, padding: "16px 18px", boxShadow: "0 10px 26px rgba(0,0,0,0.1)", transform: `scale(${s})`, opacity: s, justifyContent: ultimo ? "center" : "flex-start" }}>
                <div style={{ width: 62, height: 62, borderRadius: 12, background: ultimo ? ROJO : TINTA, color: "white", fontFamily: COND, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
                <div>
                  <div style={{ fontFamily: estilo.sans, fontWeight: 800, fontSize: 34, color: ultimo ? ROJO : TINTA }}>{nombre}</div>
                  <div style={{ fontFamily: MONO, fontSize: 20, opacity: 0.5 }}>{`// ${sub}`}</div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    case "cierre": {
      const s = muelle(f, fps, 6, 9, 200);
      return (
        <div style={{ position: "absolute", top: 640, left: 70, right: 70, textAlign: "center" }}>
          <div style={{ fontFamily: COND, fontSize: 90, color: TINTA }}>COMENTA</div>
          <div style={{ display: "inline-block", fontFamily: COND, fontSize: 190, color: "white", background: ROJO, borderRadius: 24, padding: "0 50px", transform: `rotate(-3deg) scale(${s})`, boxShadow: `10px 10px 0 ${TINTA}` }}>
            {t.palabra}
          </div>
          <div style={{ fontFamily: estilo.serif, fontStyle: "italic", fontSize: 52, marginTop: 40 }}>y te lo mando gratis por DM</div>
        </div>
      );
    }
  }
};

// ---------- escena ----------

const EscenaVista: React.FC<{ e: Escena }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = e.segundos * fps;
  const t1 = muelle(frame, fps, 2, 14);
  const num = muelle(frame, fps, 6, 10, 200);

  // Frase de voz: las palabras pasan de gris a negro según avanza la escena.
  const palabras = e.frase.split(" ");
  const avance = interpolate(frame, [3, total - 10], [0, palabras.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 150, left: 70, fontFamily: MONO, fontSize: 28, color: TINTA, opacity: 0.55 }}>{`// ${e.etiqueta}`}</div>
      <div style={{ position: "absolute", top: 200, left: 70, right: 70, fontFamily: estilo.sans, fontWeight: 600, fontSize: 56, lineHeight: 1.2, color: TINTA }}>
        {palabras.map((w, i) => {
          const rojo = w.startsWith("*");
          const limpio = w.replace(/\*/g, "");
          return (
            <span
              key={i}
              style={{
                opacity: i < avance ? 1 : 0.2,
                color: rojo ? ROJO : TINTA,
                fontFamily: rojo ? estilo.serif : estilo.sans,
                fontStyle: rojo ? "italic" : "normal",
                marginRight: 14,
                display: "inline-block",
              }}
            >
              {limpio}
            </span>
          );
        })}
      </div>

      {e.sobreTitulo && <div style={{ position: "absolute", top: 450, left: 70, fontFamily: MONO, fontSize: 24, color: TINTA, opacity: 0.5 }}>{`// ${e.sobreTitulo}`}</div>}
      {e.titulo && (
        <div
          style={{
            position: "absolute",
            top: 480,
            left: 70,
            right: 210,
            fontFamily: COND,
            fontSize: Math.min(112, 800 / (e.titulo.replace(/\*/g, "").length * 0.47)),
            lineHeight: 1,
            textTransform: "uppercase",
            color: TINTA,
            transform: `translateY(${(1 - t1) * 40}px)`,
            opacity: t1,
            whiteSpace: "nowrap",
          }}
        >
          {trozos(e.titulo).map((x, i) => (
            <span key={i} style={{ color: x.rojo ? ROJO : TINTA }}>
              {x.s}
            </span>
          ))}
        </div>
      )}
      {e.numero !== undefined && (
        <div style={{ position: "absolute", top: 490, right: 70, width: 100, height: 110, borderRadius: 14, background: TINTA, color: "white", fontFamily: COND, fontSize: 76, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${num}) rotate(${(1 - num) * 40}deg)` }}>
          {e.numero}
        </div>
      )}

      <TarjetaVista t={e.tarjeta} f={frame} fps={fps} />
    </AbsoluteFill>
  );
};

export const Pasos: React.FC<PasosProps> = ({ escenas }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = muelle(frame, fps, 0, 10);
  const balanceo = Math.sin(frame / 10) * 2.5;
  const habla = 1 + Math.abs(Math.sin(frame * 0.55)) * 0.025;
  let desde = 0;
  return (
    <AbsoluteFill style={{ background: FONDO }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(20,20,20,0.12) 1.5px, transparent 1.5px)", backgroundSize: "24px 24px", opacity: 0.6 }} />
      {escenas.map((e, i) => {
        const dur = Math.round(e.segundos * fps);
        const s = (
          <Sequence key={i} from={desde} durationInFrames={dur}>
            <EscenaVista e={e} />
          </Sequence>
        );
        desde += dur;
        return s;
      })}
      <Img
        src={staticFile("michi/senalando.png")}
        style={{ position: "absolute", width: 520, right: -50, bottom: -60, transform: `translateY(${(1 - entra) * 500}px) rotate(${balanceo}deg) scale(${habla})`, transformOrigin: "bottom center" }}
      />
    </AbsoluteFill>
  );
};
