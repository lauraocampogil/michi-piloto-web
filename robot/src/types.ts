export type Pose =
  | "gafas-abajo"
  | "sorprendido"
  | "preocupado"
  | "guino"
  | "senalando"
  | "saluda";

export type Escena = {
  /** gancho = portada animada, punto = herramienta numerada, cierre = llamada a la acción */
  tipo: "gancho" | "punto" | "cierre";
  /** Lo que dice el Michi en esta escena */
  texto: string;
  pose: Pose;
  /** Solo en "punto": número grande que se muestra */
  numero?: number;
  /** Solo en "punto": nombre de la herramienta, en grande */
  titulo?: string;
  /** Ruta dentro de public/: grabación (.mp4/.webm/.mov) o captura (.png/.jpg) */
  pantalla?: string;
  /** Web oficial de la herramienta (se captura automáticamente) */
  url?: string;
  /** Prompt de vídeo IA para animar al Michi en esta escena */
  clip?: string;
  /** Clip generado por IA (ruta dentro de public/) */
  video?: string;
  /** Duración del clip en segundos (se calcula al montar) */
  videoDuracion?: number;
};

export type Guion = {
  id: string;
  palabraClave: string;
  portada: {
    linea1: string;
    linea2: string;
    /** Ilustración de puntillismo (opcional), ruta dentro de public/ */
    imagen?: string;
  };
  escenas: Escena[];
};

export type Palabra = { w: string; start: number; end: number };

export type Tiempos = {
  duracion: number;
  palabras: Palabra[];
  escenas: { start: number; end: number }[];
  /** true si hay voz real (voz.mp3); false si los tiempos son estimados */
  conVoz: boolean;
};

export type ReelProps = { id: string; guion?: Guion; tiempos?: Tiempos };
