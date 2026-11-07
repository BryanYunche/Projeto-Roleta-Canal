"use client";

import { useEffect, useRef } from "react";
import { playTimeline } from "@/lib/audio/click";
import { simular } from "@/lib/roulette/engine";
import type { MemeModel, RoletaModel } from "@/lib/roulette/types";
import { FRAME_H, FRAME_W, paintFrame } from "@/components/wheel/paint";

let sharedAudio: AudioContext | null = null;

export function unlockAudio() {
  if (typeof window === "undefined") return null;
  sharedAudio ??= new AudioContext();
  void sharedAudio.resume();
  return sharedAudio;
}

type Props = {
  roleta: RoletaModel;
  memes: MemeModel[];
  seed: number;
  mode?: "play" | "record";
  autoPlay?: boolean;
  className?: string;
};

export function RouletteStage({ roleta, memes, seed, mode = "play", autoPlay = false, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<string, CanvasImageSource>>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let cancel = false;
    let frame = 0;
    let source: AudioBufferSourceNode | null = null;
    const sim = simular(roleta, memes, seed);

    const draw = (time: number) => {
      if (cancel) return;
      paintFrame(ctx, roleta, sim, time, imagesRef.current);
    };

    const boot = async () => {
      await Promise.all([
        document.fonts.load("700 48px Inter"),
        document.fonts.load("700 48px Cinzel"),
        document.fonts.load("700 48px Montserrat"),
      ]);
      imagesRef.current = await loadImages(memes);
      if (cancel) return;
      draw(0);
      if (mode === "record") {
        window.__forge = {
          ready: true,
          duration: sim.duracaoExata,
          renderFrame: (time: number) => draw(time),
        };
        return;
      }
      if (!autoPlay) return;
      const audio = unlockAudio();
      if (!audio) return;
      const start = audio.currentTime + 0.06;
      source = playTimeline(audio, sim.ticks, sim.duracaoExata, start);
      const loop = () => {
        if (cancel) return;
        const time = audio.currentTime - start;
        draw(Math.max(0, time));
        if (time < sim.duracaoExata) frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    };

    void boot();
    return () => {
      cancel = true;
      cancelAnimationFrame(frame);
      source?.stop();
      if (mode === "record") delete window.__forge;
    };
  }, [roleta, memes, seed, mode, autoPlay]);

  return (
    <canvas
      ref={canvasRef}
      id="forge-canvas"
      width={FRAME_W}
      height={FRAME_H}
      className={className}
    />
  );
}

async function loadImages(memes: MemeModel[]) {
  const map = new Map<string, CanvasImageSource>();
  await Promise.all(
    memes.map(async (meme) => {
      if (meme.tipoMidia === "VIDEO") {
        const video = document.createElement("video");
        video.src = meme.arquivoUrl;
        video.muted = true;
        video.playsInline = true;
        await new Promise<void>((resolve) => {
          video.onloadeddata = () => resolve();
          video.onerror = () => resolve();
        });
        map.set(meme.arquivoUrl, video);
        return;
      }
      const image = new Image();
      image.src = meme.arquivoUrl;
      try {
        await image.decode();
        map.set(meme.arquivoUrl, image);
      } catch {
        /* meme ausente não interrompe o giro */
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
