"use client";

import { useEffect, useRef } from "react";
import { AudioManager } from "@/lib/audio/manager";
import { simular } from "@/lib/roulette/engine";
import type { FaixaModel, OpcoesTake, RoletaModel } from "@/lib/roulette/types";
import { FRAME_H, FRAME_W, paintFrame } from "@/components/wheel/paint";
import { carregarAvatar3d, type Avatar3d } from "@/components/wheel/avatar3d";
import { FONT_OPTIONS } from "@/lib/fonts";
import { decodeAnimated, isAnimated, type Midia } from "@/lib/media/animated";

let sharedAudio: AudioContext | null = null;

export function unlockAudio() {
  if (typeof window === "undefined") return null;
  sharedAudio ??= new AudioContext();
  void sharedAudio.resume();
  return sharedAudio;
}

type Props = {
  roleta: RoletaModel;
  faixas?: FaixaModel[];
  seed: number;
  /** Resultados forçados e imagem da revelação do take. */
  opcoes?: OpcoesTake;
  mode?: "play" | "record";
  autoPlay?: boolean;
  className?: string;
};

const SEM_OPCOES: OpcoesTake = {};

export function RouletteStage({ roleta, faixas = [], seed, opcoes = SEM_OPCOES, mode = "play", autoPlay = false, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<string, Midia>>(new Map());
  const managerRef = useRef<AudioManager | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = mode === "record" ? 1 : Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FRAME_W * dpr;
    canvas.height = FRAME_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let cancel = false;
    let frame = 0;
    let avatar: Avatar3d | null = null;
    const sim = simular(roleta, seed, faixas, opcoes);
    const draw = (time: number) => {
      if (cancel) return;
      paintFrame(ctx, roleta, sim, time, imagesRef.current, avatar);
    };
    const boot = async () => {
      await Promise.all(FONT_OPTIONS.map((font) => document.fonts.load(font.load)));
      liberar(imagesRef.current);
      // Imagens do avatar do narrador (uma por emoção) e da revelação final.
      const urlsImagens = [...Object.values(roleta.narrador?.avatar ?? {}), sim.revelacao?.url].filter((url): url is string => Boolean(url));
      const carregadas = await loadImages([...new Set(urlsImagens)]);
      if (cancel) {
        liberar(carregadas);
        return;
      }
      imagesRef.current = carregadas;
      if (roleta.narrador?.modelo3dUrl) {
        // Modelo com defeito não impede o vídeo: cai nas imagens por emoção.
        const carregado = await carregarAvatar3d(roleta.narrador.modelo3dUrl, mode === "record" ? 15 : 0).catch((error: unknown) => {
          console.warn("Avatar 3D não carregou:", error);
          return null;
        });
        if (cancel) {
          carregado?.liberar();
          return;
        }
        avatar = carregado;
      }
      if (cancel) return;
      draw(0);
      if (mode === "record") {
        window.__forge = { ready: true, duration: sim.duracaoExata, renderFrame: draw };
        return;
      }
      if (!autoPlay) return;
      const audio = unlockAudio();
      if (!audio) return;
      const manager = new AudioManager(audio, roleta.estiloTick, roleta.estiloSelecao);
      const selections = sim.phases.flatMap((phase) => (phase.kind === "spin" ? [phase.t1] : phase.kind === "revelacao" ? [phase.t0] : []));
      managerRef.current = manager;
      const urls = [sim.faixa?.arquivoUrl, ...sim.falas.map((cue) => cue.fala.audioUrl)].filter((url): url is string => Boolean(url));
      await Promise.all(urls.map((url) => manager.load(url)));
      if (cancel) return;
      manager.startBgm(sim.faixa?.arquivoUrl ?? null);
      const start = audio.currentTime;
      const loop = () => {
        if (cancel) return;
        const time = Math.max(0, audio.currentTime - start);
        draw(time);
        const falaAtiva = sim.falas.find((cue) => time >= cue.t0 && time < cue.t0 + cue.duracao);
        manager.update(
          time,
          sim.duracaoExata,
          roleta.volumeMusica,
          roleta.fadeInSegundos,
          roleta.fadeOutSegundos,
          sim.ticks,
          roleta.volumeTick,
          selections,
          roleta.volumeSelecao,
          falaAtiva ? { key: `fala-${falaAtiva.t0}`, url: falaAtiva.fala.audioUrl ?? null } : null,
        );
        if (time < sim.duracaoExata) frame = requestAnimationFrame(loop);
        else manager.stop();
      };
      frame = requestAnimationFrame(loop);
    };
    void boot();
    return () => {
      cancel = true;
      cancelAnimationFrame(frame);
      avatar?.liberar();
      managerRef.current?.stop();
      if (mode === "record") delete window.__forge;
    };
  }, [roleta, faixas, seed, opcoes, mode, autoPlay]);

  return <canvas ref={canvasRef} id="forge-canvas" width={FRAME_W} height={FRAME_H} className={className} />;
}

function liberar(map: Map<string, Midia>) {
  for (const source of map.values()) {
    if (isAnimated(source)) source.frames.forEach((frame) => frame.close());
  }
  map.clear();
}

async function loadImages(urls: string[]) {
  const map = new Map<string, Midia>();
  await Promise.all(
    urls.map(async (url) => {
      if (/\.gif($|\?)/i.test(url)) {
        try {
          const anim = await decodeAnimated(url);
          if (anim) {
            map.set(url, anim);
            return;
          }
        } catch {
          /* sem ImageDecoder ou GIF inválido: cai no <img>, que anima só no teste ao vivo */
        }
      }
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
        map.set(url, image);
      } catch {
        /* imagem ausente não interrompe o giro */
      }
    }),
  );
  return map;
}

declare global {
  interface Window {
    __forge?: {
      ready: boolean;
      duration: number;
      renderFrame: (time: number) => void;
    };
  }
}
