import { parseMedia } from "@remotion/media-parser";
import { Composition, staticFile } from "remotion";
import { estilo } from "./estilo";
import { Reel } from "./Reel";
import { Escondida, type EscondidaProps } from "./Escondida";
import { Mente, type MenteProps } from "./Mente";
import { Vuelo, type VueloProps } from "./Vuelo";
import { VueloLargo, type VueloLargoProps } from "./VueloLargo";
import { Viral, type ViralProps } from "./Viral";
import { Pasos, type PasosProps } from "./Pasos";
import { Tutorial, type TutorialProps } from "./Tutorial";
import { Mundo, type MundoProps } from "./Mundo";
import { POST, Post, type Carrusel, type PostProps } from "./Post";
import { estimarTiempos } from "./tiempos";
import type { Guion, ReelProps, Tiempos } from "./types";

const POSES = ["gafas-abajo", "sorprendido", "preocupado", "guino", "senalando", "saluda"];

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="VueloLargo"
    component={VueloLargo}
    width={1920}
    height={1080}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "l01-despegue" } as unknown as VueloLargoProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: VueloLargoProps = await fetch(staticFile(`${id}/vuelo.json`)).then((r) => r.json());
      const segundos = datos.escenas.reduce((a, e) => a + e.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Vuelo"
    component={Vuelo}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "v01-despegue" } as unknown as VueloProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: VueloProps = await fetch(staticFile(`${id}/vuelo.json`)).then((r) => r.json());
      const segundos = datos.escenas.reduce((a, e) => a + e.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Mente"
    component={Mente}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "m01-reciprocidad" } as unknown as MenteProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: MenteProps = await fetch(staticFile(`${id}/mente.json`)).then((r) => r.json());
      const segundos = datos.escenas.reduce((a, e) => a + e.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Escondida"
    component={Escondida}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "e01-radio" } as unknown as EscondidaProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: EscondidaProps = await fetch(staticFile(`${id}/escondida.json`)).then((r) => r.json());
      const segundos = datos.escenas.reduce((a, e) => a + e.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Viral"
    component={Viral}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "v02-limite" } as unknown as ViralProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: ViralProps = await fetch(staticFile(`${id}/viral.json`)).then((r) => r.json());
      const segundos = datos.escenas.reduce((a, e) => a + e.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Pasos"
    component={Pasos}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "t01-pasos" } as unknown as PasosProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: PasosProps = await fetch(staticFile(`${id}/pasos.json`)).then((r) => r.json());
      const segundos = datos.escenas.reduce((a, e) => a + e.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Tutorial"
    component={Tutorial}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "t00-prueba" } as unknown as TutorialProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: TutorialProps = await fetch(staticFile(`${id}/tutorial.json`)).then((r) => r.json());
      const segundos = datos.pasos.reduce((a, p) => a + p.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Mundo"
    component={Mundo}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={300}
    defaultProps={{ id: "m00-prueba" } as unknown as MundoProps & { id: string }}
    calculateMetadata={async ({ props }) => {
      const id = (props as unknown as { id: string }).id;
      const datos: MundoProps = await fetch(staticFile(`${id}/mundo.json`)).then((r) => r.json());
      const segundos = datos.planos.reduce((a, p) => a + p.segundos, 0);
      return { durationInFrames: Math.round(segundos * estilo.fps), props: { ...props, ...datos } };
    }}
  />
  <Composition
    id="Post"
    component={Post}
    width={POST.ancho}
    height={POST.alto}
    fps={30}
    durationInFrames={60}
    defaultProps={{ id: "p01-limite", n: 0 } as PostProps}
    calculateMetadata={async ({ props }) => {
      const carrusel: Carrusel = await fetch(staticFile(`${props.id}/post.json`)).then((r) => r.json());
      const imagenesMichi: string[] = [];
      for (const pose of POSES) {
        const r = await fetch(staticFile(`michi/${pose}.png`), { method: "HEAD" }).catch(() => null);
        if (r?.ok) imagenesMichi.push(pose);
      }
      return { props: { ...props, carrusel, imagenesMichi } };
    }}
  />
  <Composition
    id="Reel"
    component={Reel}
    width={estilo.ancho}
    height={estilo.alto}
    fps={estilo.fps}
    durationInFrames={30 * 40}
    defaultProps={{ id: "v01-limite" } as ReelProps}
    calculateMetadata={async ({ props }) => {
      const guion: Guion = await fetch(staticFile(`${props.id}/guion.json`)).then((r) => r.json());
      let tiempos: Tiempos;
      try {
        const r = await fetch(staticFile(`${props.id}/tiempos.json`));
        if (!r.ok) throw new Error("sin tiempos");
        tiempos = await r.json();
      } catch {
        tiempos = estimarTiempos(guion);
      }
      // Duración de cada clip de IA, para ajustarlo a lo que dura su escena.
      for (const escena of guion.escenas) {
        if (!escena.video) continue;
        try {
          const { durationInSeconds } = await parseMedia({
            src: new URL(staticFile(escena.video), window.location.href).toString(),
            fields: { durationInSeconds: true },
            acknowledgeRemotionLicense: true,
          });
          escena.videoDuracion = durationInSeconds ?? undefined;
        } catch {
          escena.video = undefined;
        }
      }
      return {
        durationInFrames: Math.ceil(tiempos.duracion * estilo.fps),
        props: { ...props, guion, tiempos },
      };
    }}
  />
  </>
);
