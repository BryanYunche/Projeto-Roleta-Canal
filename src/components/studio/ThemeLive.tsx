"use client";

import { useEffect, useRef } from "react";
import { toCategoria, toRoleta, type ApiCategoria, type ApiRoleta } from "@/lib/api";
import { paintPreview, FRAME_H, FRAME_W } from "@/components/wheel/paint";
import { THEMES } from "@/components/wheel/theme-paint";
import type { ThemeId } from "@/lib/roulette/types";

export function ThemeLive({
  draft,
  categorias,
  onTheme,
}: {
  draft: ApiRoleta;
  categorias: ApiCategoria[];
  onTheme: (theme: ThemeId) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roleta = toRoleta(draft);
  const categoria = categorias[0] ? toCategoria(categorias[0]) : null;

  const signature = `${draft.tema}|${categorias[0]?.id}|${categorias[0]?.itens.map((item) => item.id + item.peso + item.cor_fundo).join(",")}`;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !categoria) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const loop = (now: number) => {
      paintPreview(ctx, { ...roleta, tema: draft.tema ?? "ANIME" }, categoria, (now / 40) % 360);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [signature]);

  return (
    <div className="grid gap-3 lg:grid-cols-[180px_1fr]">
      <canvas ref={canvasRef} width={FRAME_W} height={FRAME_H} className="h-[420px] w-auto justify-self-center rounded-2xl bg-black" />
      <div>
        <p className="text-sm text-mist">Tema ao vivo</p>
        <div className="mt-2 grid gap-2">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => onTheme(theme.id)}
              className={`rounded-xl border px-3 py-2 text-left text-sm ${draft.tema === theme.id ? "border-ember bg-ember/15" : "border-line"}`}
            >
              <strong>{theme.nome}</strong>
              <span className="mt-1 block text-xs text-mist">{theme.resumo}</span>
            </button>
          ))}
        </div>
        <ul className="mt-3 space-y-1 text-sm">
          {(categorias[0]?.itens ?? []).map((item) => (
            <li key={item.id} className="flex justify-between gap-2">
              <span style={{ color: item.cor_fundo }}>{item.nome}</span>
              <span className="text-mist">peso {item.peso} · {item.chance_percent.toFixed(2)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
