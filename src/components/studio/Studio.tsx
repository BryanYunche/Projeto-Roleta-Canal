"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Clapperboard, Film, Library, Mic, SlidersHorizontal } from "lucide-react";
import { api, type ApiCategoria, type ApiFaixa, type ApiNarrador, type ApiRoleta } from "@/lib/api";
import { NarradorPanel } from "@/components/studio/NarradorPanel";
import { AttributesPanel } from "@/components/studio/AttributesPanel";
import { RoulettesPanel } from "@/components/studio/RoulettesPanel";
import { GaleriaPanel } from "@/components/studio/GaleriaPanel";
import { ServicosPanel } from "@/components/studio/ServicosPanel";
import { useRenderProgress } from "@/components/studio/render-progress";

type Tab = "atributos" | "narrador" | "roletas" | "galeria" | "servicos";

export function Studio() {
  const [tab, setTab] = useState<Tab>("roletas");
  const [atributos, setAtributos] = useState<ApiCategoria[]>([]);
  const [roletas, setRoletas] = useState<ApiRoleta[]>([]);
  const [faixas, setFaixas] = useState<ApiFaixa[]>([]);
  const [narradores, setNarradores] = useState<ApiNarrador[]>([]);
  const [curva, setCurva] = useState(50);
  const [error, setError] = useState<string | null>(null);
  const [chave, setChave] = useState("");
  const [loading, setLoading] = useState(true);
  const renderProgress = useRenderProgress();

  const reload = useCallback(async () => {
    setError(null);
    try {
      const [attr, roleta, tracks, ajuste, narr] = await Promise.all([
        api<{ atributos: ApiCategoria[] }>("/api/v1/attributes"),
        api<{ roletas: ApiRoleta[] }>("/api/v1/roulettes"),
        api<{ faixas: ApiFaixa[] }>("/api/v1/tracks"),
        api<{ curva_chance: number }>("/api/v1/settings"),
        api<{ narradores: ApiNarrador[] }>("/api/v1/narrators"),
      ]);
      setNarradores(narr.narradores);
      setAtributos(attr.atributos);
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
              Catálogo de atributos, narradores e roletas prontos para simular e renderizar sem abrir o painel.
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
          <TabButton active={tab === "narrador"} onClick={() => setTab("narrador")} icon={<Mic size={16} />} label="Narrador" />
          <TabButton active={tab === "roletas"} onClick={() => setTab("roletas")} icon={<Clapperboard size={16} />} label="Roletas" />
          <TabButton active={tab === "galeria"} onClick={() => setTab("galeria")} icon={<Film size={16} />} label="Galeria" />
          <TabButton active={tab === "servicos"} onClick={() => setTab("servicos")} icon={<SlidersHorizontal size={16} />} label="Serviços" />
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
          {error === "Informe a chave de acesso." ? (
            <form
              className="max-w-md space-y-3 rounded-2xl border border-line bg-panel p-4"
              onSubmit={async (event) => {
                event.preventDefault();
                setError(null);
                try {
                  await api("/api/v1/sessao", { method: "POST", body: JSON.stringify({ chave }) });
                  setChave("");
                  await reload();
                } catch (reason) {
                  setError(reason instanceof Error ? reason.message : "Chave recusada.");
                }
              }}
            >
              <h2 className="font-display text-2xl text-stone-50">Chave da VPS</h2>
              <p className="text-sm text-mist">Este estúdio pede a chave definida em ROULETTE_API_TOKEN. Ela fica num cookie deste navegador.</p>
              <input type="password" autoComplete="current-password" className="w-full rounded-lg border border-line bg-ink px-3 py-2" value={chave} onChange={(event) => setChave(event.target.value)} />
              <button className="rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink" type="submit">Entrar</button>
            </form>
          ) : (
            <>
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
              <div className={tab === "narrador" ? "" : "hidden"}>
                <NarradorPanel narradores={narradores} onChange={reload} />
              </div>
              <div className={tab === "roletas" ? "" : "hidden"}>
                <RoulettesPanel roletas={roletas} atributos={atributos} faixas={faixas} narradores={narradores} curva={curva} onChange={reload} />
              </div>
              <div className={tab === "galeria" ? "" : "hidden"}>
                <GaleriaPanel />
              </div>
              <div className={tab === "servicos" ? "" : "hidden"}>
                <ServicosPanel />
              </div>
            </>
          )}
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
