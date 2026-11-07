"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Clapperboard, Play } from "lucide-react";
import { api, toFaixa, toMeme, toRoleta, type ApiCategoria, type ApiFaixa, type ApiMeme, type ApiRoleta } from "@/lib/api";
import { estimarDuracao } from "@/lib/roulette/engine";
import type { ModoMusica, ThemeId } from "@/lib/roulette/types";
import { RouletteStage, unlockAudio } from "@/components/wheel/RouletteStage";
import { ThemeLive } from "@/components/studio/ThemeLive";

type Draft = {
  id?: string;
  nome_projeto: string;
  cor_fundo_video: string;
  cor_letra_global: string;
  tempo_giro_segundos: number;
  tempo_meme_segundos: number;
  tempo_transicao_segundos: number;
  tempo_ficha_final_segundos: number;
  tema: ThemeId;
  modo_musica: ModoMusica;
  faixa_id: string | null;
  volume_musica: number;
  fade_in_segundos: number;
  fade_out_segundos: number;
  categoria_ids: string[];
};

export function RoulettesPanel({
  roletas,
  atributos,
  memes,
  faixas,
  onChange,
}: {
  roletas: ApiRoleta[];
  atributos: ApiCategoria[];
  memes: ApiMeme[];
  faixas: ApiFaixa[];
  onChange: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft | null>(roletas[0] ? fromApi(roletas[0]) : null);
  const [openId, setOpenId] = useState<string | null>(roletas[0]?.id ?? null);
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [test, setTest] = useState<{ roleta: ApiRoleta; seed: number } | null>(null);
  const [renderMsg, setRenderMsg] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const estimate = useMemo(() => {
    if (!draft) return null;
    const categorias = draft.categoria_ids
      .map((id) => atributos.find((item) => item.id === id))
      .filter((item): item is ApiCategoria => Boolean(item))
      .map((categoria) => toRoleta(fakeRoleta(draft, [categoria])).categorias[0]);
    if (categorias.length === 0) return null;
    return estimarDuracao({ ...toRoleta(fakeRoleta(draft, [])), categorias }, memes.map(toMeme));
  }, [draft, atributos, memes]);

  async function save() {
    if (!draft) return;
    setMessage(null);
    const payload = { ...draft };
    try {
      if (draft.id) await api(`/api/v1/roulettes/${draft.id}`, { method: "PUT", body: JSON.stringify(payload) });
      else {
        const created = await api<{ roleta: ApiRoleta }>("/api/v1/roulettes", { method: "POST", body: JSON.stringify(payload) });
        setDraft(fromApi(created.roleta));
      }
      setMessage("Roleta salva.");
      await onChange();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao salvar.");
    }
  }

  async function renderVideo(roleta: ApiRoleta) {
    setRendering(true);
    setRenderMsg("Gravando o quadro 9:16 em modo headless. O tempo acompanha a duração do vídeo.");
    try {
      const result = await api<{ arquivo: string; download_url: string; ficha: { duracao_exata_segundos: number; rank: string } }>(
        `/api/v1/roulettes/${roleta.id}/render`,
        { method: "POST", body: JSON.stringify({ fps: 24 }) },
      );
      setRenderMsg(`Vídeo pronto (${result.ficha.duracao_exata_segundos}s, rank ${result.ficha.rank}). Arquivo: ${result.arquivo}`);
      window.open(result.download_url, "_blank");
    } catch (error) {
      setRenderMsg(error instanceof Error ? error.message : "Falha ao gerar o vídeo.");
    } finally {
      setRendering(false);
    }
  }

  function move(index: number, delta: number) {
    if (!draft) return;
    const next = [...draft.categoria_ids];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setDraft({ ...draft, categoria_ids: next });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3">
        {roletas.map((roleta) => (
          <article key={roleta.id} className="rounded-2xl border border-line bg-panel p-4">
            <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => { setOpenId(openId === roleta.id ? null : roleta.id); setDraft(fromApi(roleta)); }}>
              <div>
                <h2 className="font-display text-2xl">{roleta.nome_projeto}</h2>
                <p className="text-sm text-mist">{roleta.categorias.length} atributos em sequência</p>
              </div>
              <span className="rounded-full bg-ember px-3 py-1 text-sm font-semibold text-ink">
                Duração estimada: {roleta.duracao_estimada.tempo_maximo_segundos.toFixed(1)}s
              </span>
            </button>
            {openId === roleta.id && (
              <div className="mt-4 space-y-3">
                {roleta.categorias.map((categoria) => (
                  <div key={categoria.id} className="rounded-xl border border-line">
                    <button className="flex w-full items-center justify-between px-3 py-2 text-left" onClick={() => setOpenCat(openCat === categoria.id ? null : categoria.id)}>
                      <span>{categoria.icone} {categoria.titulo}</span>
                      <span className="text-xs text-mist">{categoria.itens.length} itens</span>
                    </button>
                    {openCat === categoria.id && (
                      <ul className="space-y-1 px-3 pb-3 text-sm">
                        {categoria.itens.map((item) => (
                          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink px-2 py-1">
                            <span style={{ color: item.cor_fundo }}>{item.nome}</span>
                            <span className="text-mist">peso {item.peso} · {(item.chance_percent).toFixed(2)}% · {item.angulo.toFixed(1)}°</span>
                            {item.meme_tag && <span className="rounded-full bg-ember/15 px-2 text-xs text-ember">{item.meme_tag}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button
                    className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink"
                    onClick={() => {
                      unlockAudio();
                      setTest({ roleta, seed: Math.floor(Math.random() * 1_000_000_000) });
                    }}
                  >
                    <Play size={16} /> Testar Roleta
                  </button>
                  <button disabled={rendering} className="flex items-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50" onClick={() => void renderVideo(roleta)}>
                    <Clapperboard size={16} /> Gerar Vídeo (MP4)
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
      {renderMsg && <p className="rounded-xl border border-line bg-ink px-4 py-3 text-sm text-stone-200">{renderMsg}</p>}
      <section className="rounded-2xl border border-line bg-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl">{draft?.id ? "Editar roleta" : "Nova roleta"}</h2>
          <button className="text-sm text-ember" onClick={() => setDraft({
            nome_projeto: "Nova roleta",
            cor_fundo_video: "#000000",
            cor_letra_global: "#FFFFFF",
            tempo_giro_segundos: 4.5,
            tempo_meme_segundos: 0.7,
            tempo_transicao_segundos: 0.8,
            tempo_ficha_final_segundos: 4,
            tema: "ANIME",
            modo_musica: "ALEATORIA",
            faixa_id: faixas[0]?.id ?? null,
            volume_musica: 0.45,
            fade_in_segundos: 1.2,
            fade_out_segundos: 1.4,
            categoria_ids: atributos.slice(0, 1).map((item) => item.id),
          })}>Criar outra</button>
        </div>
        {draft && (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm text-mist">Projeto
              <input className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.nome_projeto} onChange={(e) => setDraft({ ...draft, nome_projeto: e.target.value })} />
            </label>
            <label className="text-sm text-mist">Giro de cada atributo (s)
              <input type="number" step={0.1} className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.tempo_giro_segundos} onChange={(e) => setDraft({ ...draft, tempo_giro_segundos: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-mist">Fundo do vídeo
              <input type="color" className="mt-1" value={draft.cor_fundo_video} onChange={(e) => setDraft({ ...draft, cor_fundo_video: e.target.value })} />
            </label>
            <label className="text-sm text-mist">Letra global
              <input type="color" className="mt-1" value={draft.cor_letra_global} onChange={(e) => setDraft({ ...draft, cor_letra_global: e.target.value })} />
            </label>
            <div className="md:col-span-2">
              <p className="mb-2 text-sm text-mist">Categorias na ordem do vídeo</p>
              <div className="space-y-2">
                {draft.categoria_ids.map((id, index) => {
                  const categoria = atributos.find((item) => item.id === id);
                  return (
                    <div key={`${id}-${index}`} className="flex items-center justify-between rounded-lg bg-ink px-3 py-2">
                      <span>{categoria ? `${categoria.icone} ${categoria.titulo}` : id}</span>
                      <span className="flex gap-2">
                        <button onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
                        <button onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
                        <button className="text-xs text-red-300" onClick={() => setDraft({ ...draft, categoria_ids: draft.categoria_ids.filter((_, i) => i !== index) })}>tirar</button>
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {atributos.map((categoria) => (
                  <button key={categoria.id} className="rounded-full border border-line px-3 py-1 text-xs" onClick={() => setDraft({ ...draft, categoria_ids: [...draft.categoria_ids, categoria.id] })}>
                    + {categoria.titulo}
                  </button>
                ))}
              </div>
            </div>
            <div className="md:col-span-2 rounded-2xl border border-line p-3">
              <ThemeLive
                draft={fakeRoleta(draft, draft.categoria_ids.map((id) => atributos.find((item) => item.id === id)).filter((item): item is ApiCategoria => Boolean(item)))}
                categorias={draft.categoria_ids.map((id) => atributos.find((item) => item.id === id)).filter((item): item is ApiCategoria => Boolean(item))}
                onTheme={(tema) => setDraft({ ...draft, tema })}
              />
            </div>
            <label className="text-sm text-mist">Música de fundo
              <select className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.modo_musica} onChange={(e) => setDraft({ ...draft, modo_musica: e.target.value as ModoMusica })}>
                <option value="SEM">Sem BGM</option>
                <option value="FIXA">Música fixa</option>
                <option value="ALEATORIA">Aleatória a cada rodada</option>
              </select>
            </label>
            <label className="text-sm text-mist">Faixa fixa
              <select className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.faixa_id ?? ""} onChange={(e) => setDraft({ ...draft, faixa_id: e.target.value || null })}>
                <option value="">Nenhuma</option>
                {faixas.map((faixa) => <option key={faixa.id} value={faixa.id}>{faixa.nome}{faixa.nativa ? " · nativa" : ""}</option>)}
              </select>
            </label>
            <label className="text-sm text-mist">Volume {Math.round(draft.volume_musica * 100)}%
              <input type="range" min={0} max={1} step={0.05} className="mt-2 w-full" value={draft.volume_musica} onChange={(e) => setDraft({ ...draft, volume_musica: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-mist">Fade in / out (s)
              <span className="mt-1 flex gap-2">
                <input type="number" step={0.1} className="w-full rounded-lg border border-line bg-ink px-2 py-2" value={draft.fade_in_segundos} onChange={(e) => setDraft({ ...draft, fade_in_segundos: Number(e.target.value) })} />
                <input type="number" step={0.1} className="w-full rounded-lg border border-line bg-ink px-2 py-2" value={draft.fade_out_segundos} onChange={(e) => setDraft({ ...draft, fade_out_segundos: Number(e.target.value) })} />
              </span>
            </label>
            <TrackForm onChange={onChange} />
            {estimate && (
              <p className="md:col-span-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink">
                Duração estimada do vídeo: {estimate.tempoBase.toFixed(1)}s base · até {estimate.tempoMaximo.toFixed(1)}s com memes
              </p>
            )}
            {message && <p className="text-sm text-mist md:col-span-2">{message}</p>}
            <div className="flex gap-2 md:col-span-2">
              <button className="rounded-xl bg-ember px-4 py-2 text-sm font-semibold text-ink" onClick={() => void save()}>Salvar roleta</button>
              {draft.id && <button className="rounded-xl border border-red-900 px-4 py-2 text-sm text-red-200" onClick={() => void api(`/api/v1/roulettes/${draft.id}`, { method: "DELETE" }).then(onChange)}>Excluir</button>}
            </div>
          </div>
        )}
      </section>
      {test && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/80 p-4" onClick={() => setTest(null)}>
          <div className="max-h-[92vh]" onClick={(event) => event.stopPropagation()}>
            <RouletteStage
              roleta={toRoleta(test.roleta)}
              memes={memes.map(toMeme)}
              faixas={faixas.map(toFaixa)}
              seed={test.seed}
              autoPlay
              className="h-[86vh] w-auto rounded-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function fromApi(roleta: ApiRoleta): Draft {
  return {
    id: roleta.id,
    nome_projeto: roleta.nome_projeto,
    cor_fundo_video: roleta.cor_fundo_video,
    cor_letra_global: roleta.cor_letra_global,
    tempo_giro_segundos: roleta.tempo_giro_segundos,
    tempo_meme_segundos: roleta.tempo_meme_segundos,
    tempo_transicao_segundos: roleta.tempo_transicao_segundos,
    tempo_ficha_final_segundos: roleta.tempo_ficha_final_segundos,
    tema: roleta.tema ?? "ANIME",
    modo_musica: roleta.modo_musica ?? "SEM",
    faixa_id: roleta.faixa_id ?? null,
    volume_musica: roleta.volume_musica ?? 0.45,
    fade_in_segundos: roleta.fade_in_segundos ?? 1.2,
    fade_out_segundos: roleta.fade_out_segundos ?? 1.4,
    categoria_ids: roleta.categorias.map((categoria) => categoria.id),
  };
}

function TrackForm({ onChange }: { onChange: () => Promise<void> }) {
  return (
    <form
      className="flex flex-wrap items-end gap-2 md:col-span-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        await api("/api/v1/tracks", { method: "POST", body: form });
        event.currentTarget.reset();
        await onChange();
      }}
    >
      <input name="nome" required placeholder="Nova faixa" className="rounded-lg border border-line bg-ink px-3 py-2" />
      <input name="arquivo_url" placeholder="URL do áudio" className="rounded-lg border border-line bg-ink px-3 py-2" />
      <input name="duracao_segundos" type="number" step="0.1" defaultValue="6" className="w-20 rounded-lg border border-line bg-ink px-2 py-2" />
      <input name="file" type="file" accept="audio/*" className="text-sm text-mist" />
      <button className="rounded-xl border border-line px-3 py-2 text-sm">Cadastrar música</button>
    </form>
  );
}

function fakeRoleta(draft: Draft, categorias: ApiCategoria[]): ApiRoleta {
  return {
    id: draft.id ?? "draft",
    nome_projeto: draft.nome_projeto,
    cor_fundo_video: draft.cor_fundo_video,
    cor_letra_global: draft.cor_letra_global,
    tempo_giro_segundos: draft.tempo_giro_segundos,
    tempo_meme_segundos: draft.tempo_meme_segundos,
    tempo_transicao_segundos: draft.tempo_transicao_segundos,
    tempo_ficha_final_segundos: draft.tempo_ficha_final_segundos,
    tema: draft.tema,
    modo_musica: draft.modo_musica,
    faixa_id: draft.faixa_id,
    volume_musica: draft.volume_musica,
    fade_in_segundos: draft.fade_in_segundos,
    fade_out_segundos: draft.fade_out_segundos,
    categorias,
    duracao_estimada: { atributos: categorias.length, atributos_com_tag_ativa: 0, tempo_base_segundos: 0, tempo_maximo_segundos: 0 },
  };
}
