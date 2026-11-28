"use client";

import { useEffect, useRef, useState } from "react";
import { AudioManager } from "@/lib/audio/manager";
import { simular } from "@/lib/roulette/engine";
import type { FaixaModel, MemeModel, OpcoesTake, RoletaModel } from "@/lib/roulette/types";
import { FRAME_H, FRAME_W, paintFrame } from "@/components/wheel/paint";
import { FONT_OPTIONS } from "@/lib/fonts";
import { decodeAnimated, isAnimated, type MemeSource } from "@/lib/media/animated";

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
  faixas?: FaixaModel[];
  seed: number;
  /** Resultados forçados e imagem da revelação do take. */
  opcoes?: OpcoesTake;
  mode?: "play" | "record";
  autoPlay?: boolean;
  className?: string;
};

const SEM_OPCOES: OpcoesTake = {};

export function RouletteStage({ roleta, memes, faixas = [], seed, opcoes = SEM_OPCOES, mode = "play", autoPlay = false, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<string, MemeSource>>(new Map());
  const skipRef = useRef(0);
  const clockRef = useRef(0);
  const managerRef = useRef<AudioManager | null>(null);
  const [skippable, setSkippable] = useState(false);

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
    skipRef.current = 0;
    const sim = simular(roleta, memes, seed, faixas, opcoes);
    const draw = (time: number) => {
      if (cancel) return;
      paintFrame(ctx, roleta, sim, time, imagesRef.current);
    };
    const boot = async () => {
      await Promise.all(FONT_OPTIONS.map((font) => document.fonts.load(font.load)));
      liberar(imagesRef.current);
      // Só os memes sorteados: decodificar todos os GIFs do catálogo pesaria na memória.
      const usados = [...new Map(sim.hits.flatMap((hit) => (hit.meme ? [[hit.meme.arquivoUrl, hit.meme] as const] : []))).values()];
      if (sim.revelacao) {
        const url = sim.revelacao.url;
        usados.push({ id: "revelacao", titulo: "Revelação", arquivoUrl: url, tipoMidia: /\.gif($|\?)/i.test(url) ? "GIF" : "IMAGE", tags: [], audioUrl: null, defaultDurationMs: 0, audioDurationMs: null });
      }
      const carregadas = await loadImages(usados);
      if (cancel) {
        liberar(carregadas);
        return;
      }
      imagesRef.current = carregadas;
      if (cancel) return;
      draw(0);
      if (mode === "record") {
        window.__forge = { ready: true, duration: sim.duracaoExata, renderFrame: (time: number) => draw(time) };
        return;
      }
      if (!autoPlay) return;
      const audio = unlockAudio();
      if (!audio) return;
      const manager = new AudioManager(audio, roleta.estiloTick, roleta.estiloSelecao);
      const selections = sim.phases.flatMap((phase) => (phase.kind === "spin" ? [phase.t1] : phase.kind === "revelacao" ? [phase.t0] : []));
      managerRef.current = manager;
      const urls = [sim.faixa?.arquivoUrl, ...sim.hits.map((hit) => hit.meme?.audioUrl)].filter((url): url is string => Boolean(url));
      await Promise.all(urls.map((url) => manager.load(url)));
      if (cancel) return;
      manager.startBgm(sim.faixa?.arquivoUrl ?? null);
      const start = audio.currentTime;
      const loop = () => {
        if (cancel) return;
        const time = Math.max(0, audio.currentTime - start + skipRef.current);
        clockRef.current = time;
        draw(time);
        const memePhase = sim.phases.find((phase) => phase.kind === "meme" && time >= phase.t0 && time < phase.t1);
        const meme = memePhase && memePhase.kind === "meme" ? sim.hits[memePhase.index]?.meme : null;
        setSkippable((current) => (current === Boolean(meme) ? current : Boolean(meme)));
        manager.update(
          time,
          sim.duracaoExata,
          roleta.volumeMusica,
          roleta.fadeInSegundos,
          roleta.fadeOutSegundos,
          sim.ticks,
          meme ? { key: `${memePhase?.t0}`, url: meme.audioUrl } : null,
          roleta.volumeTick,
          selections,
          roleta.volumeSelecao,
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
      managerRef.current?.stop();
      if (mode === "record") delete window.__forge;
    };
  }, [roleta, memes, faixas, seed, opcoes, mode, autoPlay]);

  const canvas = (
    <canvas ref={canvasRef} id="forge-canvas" width={FRAME_W} height={FRAME_H} className={className} />
  );
  if (mode === "record") return canvas;
  return (
    <div className="relative">
      {canvas}
      {skippable && (
        <button
          type="button"
          className="absolute bottom-[8%] left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink"
          onClick={() => {
            const time = clockRef.current;
            const sim = simular(roleta, memes, seed, faixas, opcoes);
            const live = sim.phases.find((entry) => entry.kind === "meme" && time >= entry.t0 && time < entry.t1);
            if (!live) return;
            skipRef.current += live.t1 - time;
            managerRef.current?.stopMeme();
            setSkippable(false);
          }}
        >
          Pular meme
        </button>
      )}
    </div>
  );
}

function liberar(map: Map<string, MemeSource>) {
  for (const source of map.values()) {
    if (isAnimated(source)) source.frames.forEach((frame) => frame.close());
  }
  map.clear();
}

async function loadImages(memes: MemeModel[]) {
  const map = new Map<string, MemeSource>();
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
      if (meme.tipoMidia === "GIF") {
        try {
          const anim = await decodeAnimated(meme.arquivoUrl);
          if (anim) {
            map.set(meme.arquivoUrl, anim);
            return;
          }
        } catch {
          /* sem ImageDecoder ou GIF inválido: cai no <img>, que anima só no teste ao vivo */
        }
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
