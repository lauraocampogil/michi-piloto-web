// Fuentes instaladas en el proyecto (funcionan sin conexión).
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/700.css";
import "@fontsource/fraunces/900.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";

/** Sistema visual inspirado en Loucash: gris claro, serif negro, un solo color de acento. */
export const estilo = {
  fondo: "#E9E7E3",
  tinta: "#141414",
  acento: "#E2492F",
  suave: "#D9D6D0",
  serif: "Fraunces, Georgia, serif",
  sans: "Inter, Arial, sans-serif",
  ancho: 1080,
  alto: 1920,
  fps: 30,
};

/** Palabras por segundo para estimar tiempos cuando todavía no hay voz. */
export const PALABRAS_POR_SEGUNDO = 2.6;
