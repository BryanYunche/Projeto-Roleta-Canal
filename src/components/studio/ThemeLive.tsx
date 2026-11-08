"use client";

import { useEffect, useRef } from "react";
import { toCategoria, toRoleta, type ApiCategoria, type ApiRoleta } from "@/lib/api";
import { paintPreview } from "@/components/wheel/paint";
import { THEMES } from "@/components/wheel/theme-paint";
import type { ThemeId } from "@/lib/roulette/types";

const PREVIEW = 720;

export function ThemeLive({
  draft,
  categorias,
  curva = 50,
  onTheme,
}: {
  draft: ApiRoleta;
  categorias: ApiCategoria[];
  curva?: number;
  onTheme: (theme: ThemeId) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roleta = toRoleta(draft, curva);
  const categoria = categorias[0] ? toCategoria(categorias[0], curva) : null;
  const stateRef = useRef({ roleta, categoria, theme: draft.tema ?? "ANIME" });
  stateRef.current = { roleta, categoria, theme: draft.tema ?? "ANIME" };

  const signature = `${draft.tema}|${categorias[0]?.id}|${categorias[0]?.itens.map((item) => item.id + item.peso + item.cor_fundo + item.nome).join(",")}`;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const loop = (now: number) => {
      const current = stateRef.current;
      if (current.categoria) {
        paintPreview(ctx, { ...current.roleta, tema: current.theme }, current.categoria, (now / 40) % 360);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [signature]);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[320px_220px_minmax(220px,1fr)]">
      <canvas ref={canvasRef} width={PREVIEW} height={PREVIEW} className="mx-auto aspect-square w-full max-w-[320px] rounded-2xl bg-black" />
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
      </div>
      <ul className="space-y-1 text-sm lg:max-w-sm">
        {(categorias[0]?.itens ?? []).map((item) => (
          <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
            <span className="truncate" style={{ color: item.cor_fundo }}>{item.nome}</span>
            <span className="text-mist">peso {item.peso} · {item.chance_percent.toFixed(2)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
