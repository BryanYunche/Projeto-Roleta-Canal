"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Clapperboard, Library, Smile } from "lucide-react";
import { api, type ApiCategoria, type ApiFaixa, type ApiMeme, type ApiRoleta } from "@/lib/api";
import { AttributesPanel } from "@/components/studio/AttributesPanel";
import { MemesPanel } from "@/components/studio/MemesPanel";
import { RoulettesPanel } from "@/components/studio/RoulettesPanel";
import { useRenderProgress } from "@/components/studio/render-progress";

type Tab = "atributos" | "memes" | "roletas";

export function Studio() {
  const [tab, setTab] = useState<Tab>("roletas");
  const [atributos, setAtributos] = useState<ApiCategoria[]>([]);
  const [memes, setMemes] = useState<ApiMeme[]>([]);
  const [contagem, setContagem] = useState<{ tag: string; total: number }[]>([]);
  const [roletas, setRoletas] = useState<ApiRoleta[]>([]);
  const [faixas, setFaixas] = useState<ApiFaixa[]>([]);
  const [curva, setCurva] = useState(50);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const renderProgress = useRenderProgress();

  const reload = useCallback(async () => {
    setError(null);
    try {
      const [attr, meme, roleta, tracks, ajuste] = await Promise.all([
        api<{ atributos: ApiCategoria[] }>("/api/v1/attributes"),
        api<{ memes: ApiMeme[]; contagem_por_tag: { tag: string; total: number }[] }>("/api/v1/memes"),
        api<{ roletas: ApiRoleta[] }>("/api/v1/roulettes"),
        api<{ faixas: ApiFaixa[] }>("/api/v1/tracks"),
        api<{ curva_chance: number }>("/api/v1/settings"),
      ]);
      setAtributos(attr.atributos);
      setMemes(meme.memes);
      setContagem(meme.contagem_por_tag);
      setRoletas(roleta.roletas);
      setFaixas(tracks.faixas);
      setCurva(ajuste.curva_chance);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Falha ao carregar o estúdio.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void reload();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-panel/80 px-6 py-5 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-ember">9:16 · 1080×1920</p>
            <h1 className="font-display text-3xl text-stone-50">RouletteForge Studio</h1>
            <p className="mt-1 max-w-xl text-sm text-mist">
              Catálogo de atributos, memes e roletas prontos para simular e renderizar sem abrir o painel.
            </p>
          </div>
          <a href="/docs" className="rounded-full border border-line px-4 py-2 text-sm text-stone-200 hover:border-ember">
            API / OpenAPI
          </a>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 lg:flex-col">
          <TabButton active={tab === "atributos"} onClick={() => setTab("atributos")} icon={<Library size={16} />} label="Atributos" />
          <TabButton active={tab === "memes"} onClick={() => setTab("memes")} icon={<Smile size={16} />} label="Memes" />
          <TabButton active={tab === "roletas"} onClick={() => setTab("roletas")} icon={<Clapperboard size={16} />} label="Roletas" />
        </nav>
        <main>
          {renderProgress && (
            <div className="mb-4 rounded-2xl border border-line bg-panel p-3">
              <div className="h-2 overflow-hidden rounded-full bg-ink">
                <div className="h-full bg-ember transition-[width] duration-200" style={{ width: `${Math.round(renderProgress.progress * 100)}%` }} />
              </div>
              <p className="mt-2 text-sm text-stone-200">{Math.round(renderProgress.progress * 100)}% · {renderProgress.label}</p>
              {renderProgress.detail && <p className="mt-1 text-xs text-mist">{renderProgress.detail}</p>}
            </div>
          )}
          {error && <p className="mb-4 rounded-xl border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200">{error}</p>}
          {loading ? (
            <p className="text-mist">Carregando catálogo…</p>
          ) : (
            <>
              <div className={tab === "atributos" ? "" : "hidden"}>
                <AttributesPanel
                  atributos={atributos}
                  curva={curva}
                  onCurva={async (valor) => {
                    setCurva(valor);
                    await api("/api/v1/settings", { method: "PUT", body: JSON.stringify({ curva_chance: valor }) });
                    await reload();
                  }}
                  onChange={reload}
                />
              </div>
              <div className={tab === "memes" ? "" : "hidden"}>
                <MemesPanel memes={memes} contagem={contagem} onChange={reload} />
              </div>
              <div className={tab === "roletas" ? "" : "hidden"}>
                <RoulettesPanel roletas={roletas} atributos={atributos} memes={memes} faixas={faixas} curva={curva} onChange={reload} />
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${active ? "bg-ember text-ink" : "bg-panel text-stone-200 hover:bg-white/5"}`}
    >
      {icon}
      {label}
    </button>
  );
}
