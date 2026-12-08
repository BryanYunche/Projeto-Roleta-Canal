"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Clapperboard, Play } from "lucide-react";
import { codificarPares } from "@/lib/roulette/take";
import { api, toRoleta, type ApiCategoria, type ApiFaixa, type ApiNarrador, type ApiRoleta } from "@/lib/api";
import { NARRADOR_COSMICO, NARRADOR_PADRAO } from "@/lib/presets/narradores";
import { estimarDuracao } from "@/lib/roulette/engine";
import type { EstiloSelecao, EstiloTick, ModoMusica, ThemeId } from "@/lib/roulette/types";
import { TakePanel, type Take } from "@/components/studio/TakePanel";
import { ThemeLive } from "@/components/studio/ThemeLive";
import { setRenderProgress } from "@/components/studio/render-progress";
import { THEMES } from "@/components/wheel/theme-paint";

const ORDEM_TEMA: ThemeId[] = ["RPG", "MITOLOGIA", "TOON", "ANIME", "Y2K"];
const ORDEM_ATRIBUTO = ["Raça", "Personagem", "Força", "Destreza", "Constituição", "Sabedoria", "Maldição", "Profissão", "Classe", "Mutação", "Vigor", "Destino", "Universo"];
const FILTROS_UNIVERSO: { id: ThemeId | "TODOS"; label: string }[] = [
  { id: "TODOS", label: "Todos" },
  { id: "RPG", label: "RPG" },
  { id: "MITOLOGIA", label: "Mitologia" },
  { id: "TOON", label: "Desenho" },
  { id: "ANIME", label: "Anime" },
];

type Draft = {
  id?: string;
  nome_projeto: string;
  descricao: string;
  cor_fundo_video: string;
  cor_letra_global: string;
  tempo_giro_segundos: number;
  tempo_transicao_segundos: number;
  tempo_ficha_final_segundos: number;
  tema: ThemeId;
  modo_musica: ModoMusica;
  faixa_id: string | null;
  volume_musica: number;
  fade_in_segundos: number;
  fade_out_segundos: number;
  estilo_tick: EstiloTick;
  volume_tick: number;
  gap_tick_segundos: number;
  estilo_selecao: EstiloSelecao;
  volume_selecao: number;
  narrador_id: string | null;
  revelacao_ativa: boolean;
  titulo_revelacao: string;
  prompt_revelacao: string | null;
  tempo_revelacao_segundos: number;
  categoria_ids: string[];
};

export function RoulettesPanel({
  roletas,
  atributos,
  faixas,
  narradores,
  curva,
  onChange,
}: {
  roletas: ApiRoleta[];
  atributos: ApiCategoria[];
  faixas: ApiFaixa[];
  narradores: ApiNarrador[];
  curva: number;
  onChange: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft | null>(roletas[0] ? fromApi(roletas[0]) : null);
  const [openId, setOpenId] = useState<string | null>(roletas[0]?.id ?? null);
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [test, setTest] = useState<ApiRoleta | null>(null);
  const [renderMsg, setRenderMsg] = useState<string | null>(null);
  const [renderJob, setRenderJob] = useState<{ id: string; nome: string; progress: number; label: string } | null>(null);
  useEffect(() => {
    setRenderProgress(renderJob ? { progress: renderJob.progress, label: `${renderJob.nome} · ${renderJob.label}`, detail: renderMsg } : null);
  }, [renderJob, renderMsg]);
  const [message, setMessage] = useState<string | null>(null);
  const [universo, setUniverso] = useState<ThemeId | "TODOS">("TODOS");

  const visiveis = useMemo(() => {
    const sufixo = (nome: string) => nome.split(" · ")[1] ?? nome;
    return roletas
      .filter((roleta) => universo === "TODOS" || roleta.tema === universo)
      .slice()
      .sort((a, b) => {
        const tema = ORDEM_TEMA.indexOf(a.tema ?? "ANIME") - ORDEM_TEMA.indexOf(b.tema ?? "ANIME");
        if (tema !== 0) return tema;
        return ORDEM_ATRIBUTO.indexOf(sufixo(a.nome_projeto)) - ORDEM_ATRIBUTO.indexOf(sufixo(b.nome_projeto));
      });
  }, [roletas, universo]);

  const estimate = useMemo(() => {
    if (!draft) return null;
    const categorias = draft.categoria_ids
      .map((id) => atributos.find((item) => item.id === id))
      .filter((item): item is ApiCategoria => Boolean(item))
      .map((categoria) => toRoleta(fakeRoleta(draft, [categoria]), curva).categorias[0]);
    if (categorias.length === 0) return null;
    return estimarDuracao({ ...toRoleta(fakeRoleta(draft, [], narradores), curva), categorias });
  }, [draft, atributos, narradores, curva]);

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
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao salvar.");
      return false;
    }
  }

  async function renderVideo(roleta: ApiRoleta, take: Take) {
    setRenderJob({ id: roleta.id, nome: roleta.nome_projeto, progress: 0.02, label: "Salvando o estilo escolhido" });
    setRenderMsg(null);
    try {
      if (draft?.id === roleta.id && !(await save())) throw new Error("Não foi possível salvar o estilo antes de gerar o vídeo.");
      setRenderJob({ id: roleta.id, nome: roleta.nome_projeto, progress: 0.05, label: "Abrindo o quadro 9:16" });
      const response = await fetch(`/api/v1/roulettes/${roleta.id}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
        body: JSON.stringify({
          fps: 30,
          take_id: take.takeId ?? undefined,
          seed: take.seed,
          forcados: take.opcoes.forcados,
          imagem_final_url: take.opcoes.imagemFinalUrl ?? null,
        }),
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Falha ao gerar o vídeo.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      while (!finished) {
        const chunk = await reader.read();
        finished = chunk.done;
        buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: !chunk.done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as { progress?: number; label?: string; error?: string; download_url?: string; ficha?: { duracao_exata_segundos: number; rank: string }; arquivo?: string };
          if (event.error) throw new Error(event.error);
          if (typeof event.progress === "number") {
            setRenderJob({ id: roleta.id, nome: roleta.nome_projeto, progress: event.progress, label: event.label ?? "Fabricando o vídeo" });
          }
          if (event.download_url) {
            setRenderJob({ id: roleta.id, nome: roleta.nome_projeto, progress: 1, label: "Vídeo pronto" });
            const fixos = codificarPares(take.opcoes.forcados) ? " · com resultados escolhidos" : "";
            setRenderMsg(`Vídeo pronto (seed ${take.seed}${fixos}, ${event.ficha?.duracao_exata_segundos ?? "?"}s, rank ${event.ficha?.rank ?? "?"}). Arquivo: ${event.arquivo}`);
            window.open(event.download_url, "_blank");
          }
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha ao gerar o vídeo.";
      setRenderMsg(message);
      setRenderJob((current) => current ? { ...current, label: "Falha ao gerar o vídeo" } : { id: roleta.id, nome: roleta.nome_projeto, progress: 0, label: "Falha ao gerar o vídeo" });
    }
  }

  async function excluirRoleta(roleta: ApiRoleta) {
    if (!confirm(`Excluir a roleta “${roleta.nome_projeto}”?`)) return;
    setMessage(null);
    try {
      await api(`/api/v1/roulettes/${roleta.id}`, { method: "DELETE" });
      if (openId === roleta.id) setOpenId(null);
      if (draft?.id === roleta.id) setDraft(null);
      await onChange();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao excluir.");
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
      <div className="flex flex-wrap gap-2">
        {FILTROS_UNIVERSO.map((filtro) => {
          const total = filtro.id === "TODOS" ? roletas.length : roletas.filter((roleta) => roleta.tema === filtro.id).length;
          const ativo = universo === filtro.id;
          return (
            <button
              key={filtro.id}
              className={`rounded-full border px-3 py-1 text-sm ${ativo ? "border-ember bg-ember text-ink" : "border-line text-stone-200"}`}
              onClick={() => setUniverso(filtro.id)}
            >
              {filtro.label} · {total}
            </button>
          );
        })}
      </div>
      <div className="grid gap-3">
        {visiveis.length === 0 && <p className="text-sm text-mist">Nenhuma roleta nesse universo.</p>}
        {visiveis.map((roleta) => (
          <article key={roleta.id} className="rounded-2xl border border-line bg-panel p-4">
            <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => { setOpenId(openId === roleta.id ? null : roleta.id); setDraft(fromApi(roleta)); }}>
              <div>
                <h2 className="font-display text-2xl">{roleta.nome_projeto}</h2>
                {roleta.descricao && <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-stone-300">{roleta.descricao}</p>}
                <p className="text-sm text-mist">{THEMES.find((theme) => theme.id === roleta.tema)?.nome ?? roleta.tema} · {roleta.categorias.reduce((total, categoria) => total + categoria.itens.length, 0)} valores</p>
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
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button
                    className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink"
                    onClick={() => setTest(withDraft(roleta, draft, narradores))}
                  >
                    <Play size={16} /> Testar / montar take
                  </button>
                  <button disabled={renderJob?.id === roleta.id && renderJob.progress < 1} className="flex items-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50" onClick={() => setTest(withDraft(roleta, draft, narradores))}>
                    <Clapperboard size={16} /> {renderJob?.id === roleta.id && renderJob.progress < 1 ? "Gerando…" : "Gerar Vídeo (MP4)"}
                  </button>
                  <button
                    className="rounded-xl border border-red-900 px-3 py-2 text-sm text-red-200"
                    onClick={() => void excluirRoleta(roleta)}
                  >
                    Excluir
                  </button>
                </div>
                {renderJob?.id === roleta.id && (
                  <div className="space-y-1">
                    <div className="h-2 overflow-hidden rounded-full bg-ink">
                      <div className="h-full bg-ember transition-[width] duration-200" style={{ width: `${Math.round(renderJob.progress * 100)}%` }} />
                    </div>
                    <p className="text-xs text-mist">{Math.round(renderJob.progress * 100)}% · {renderJob.label}</p>
                  </div>
                )}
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
            descricao: "",
            cor_fundo_video: "#000000",
            cor_letra_global: "#FFFFFF",
            tempo_giro_segundos: 4.5,
            tempo_transicao_segundos: 0.8,
            tempo_ficha_final_segundos: 4,
            tema: "ANIME",
            modo_musica: "ALEATORIA",
            faixa_id: faixas[0]?.id ?? null,
            volume_musica: 0.45,
            fade_in_segundos: 1.2,
            fade_out_segundos: 1.4,
            estilo_tick: "MADEIRA",
            volume_tick: 0.55,
            gap_tick_segundos: 0.055,
            estilo_selecao: "IMPACTO",
            volume_selecao: 0.7,
            narrador_id: (narradores.find((narrador) => narrador.nome === NARRADOR_COSMICO.nome) ?? narradores.find((narrador) => narrador.nome === NARRADOR_PADRAO.nome) ?? narradores[0])?.id ?? null,
            revelacao_ativa: false,
            titulo_revelacao: "E o resultado é…",
            prompt_revelacao: null,
            tempo_revelacao_segundos: 4.5,
            categoria_ids: atributos.slice(0, 1).map((item) => item.id),
          })}>Criar outra</button>
        </div>
        {draft && (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm text-mist">Projeto
              <input className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.nome_projeto} onChange={(e) => setDraft({ ...draft, nome_projeto: e.target.value })} />
            </label>
            <label className="text-sm text-mist md:col-span-2">Descrição / tema da roleta — qual universo, estilo e objetivo (entra no prompt de IA)
              <textarea
                maxLength={1000}
                placeholder="Ex.: Personagem de Dungeons & Dragons 5ª edição, fantasia medieval de mesa. Cada giro preenche um campo da ficha."
                className="mt-1 h-20 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm"
                value={draft.descricao}
                onChange={(e) => setDraft({ ...draft, descricao: e.target.value })}
              />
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
                curva={curva}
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
            <label className="text-sm text-mist">Volume da música {Math.round(draft.volume_musica * 100)}%
              <input type="range" min={0} max={1} step={0.05} className="mt-2 w-full" value={draft.volume_musica} onChange={(e) => setDraft({ ...draft, volume_musica: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-mist">Som do ponteiro
              <select className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.estilo_tick} onChange={(e) => setDraft({ ...draft, estilo_tick: e.target.value as EstiloTick })}>
                <option value="MADEIRA">Madeira</option>
                <option value="SINO">Sino</option>
                <option value="DIGITAL">Digital</option>
                <option value="ARCADE">Arcade</option>
                <option value="CRISTAL">Cristal</option>
                <option value="TAMBOR">Tambor</option>
                <option value="MOEDA">Moeda</option>
                <option value="HARPA">Harpa</option>
                <option value="GOTA">Gota</option>
                <option value="MUDO">Sem tick</option>
              </select>
            </label>
            <label className="text-sm text-mist">Som ao escolher o atributo
              <select className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.estilo_selecao} onChange={(e) => setDraft({ ...draft, estilo_selecao: e.target.value as EstiloSelecao })}>
                <option value="IMPACTO">Impacto</option>
                <option value="FANFARRA">Fanfarra</option>
                <option value="VITORIA">Vitória</option>
                <option value="CRISTAL">Cristal</option>
                <option value="HARPA">Harpa</option>
                <option value="CORO">Coro</option>
                <option value="MOEDA">Moeda</option>
                <option value="SINO">Sino</option>
                <option value="MUDO">Sem som</option>
              </select>
            </label>
            <label className="text-sm text-mist">Narrador
              <select className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.narrador_id ?? ""} onChange={(e) => setDraft({ ...draft, narrador_id: e.target.value || null })}>
                <option value="">Sem narrador</option>
                {narradores.map((narrador) => <option key={narrador.id} value={narrador.id}>{narrador.nome}{narrador.voz_ref_url ? "" : " (voz padrão)"}</option>)}
              </select>
            </label>
            <label className="text-sm text-mist">Volume do tick {Math.round(draft.volume_tick * 100)}%
              <input type="range" min={0} max={1} step={0.05} className="mt-2 w-full" value={draft.volume_tick} onChange={(e) => setDraft({ ...draft, volume_tick: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-mist">Volume da escolha {Math.round(draft.volume_selecao * 100)}%
              <input type="range" min={0} max={1} step={0.05} className="mt-2 w-full" value={draft.volume_selecao} onChange={(e) => setDraft({ ...draft, volume_selecao: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-mist">Espaço mínimo entre ticks (s)
              <input type="number" min={0} max={0.4} step={0.005} className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.gap_tick_segundos} onChange={(e) => setDraft({ ...draft, gap_tick_segundos: Number(e.target.value) })} />
            </label>
            <label className="text-sm text-mist">Fade in / out (s)
              <span className="mt-1 flex gap-2">
                <input type="number" step={0.1} className="w-full rounded-lg border border-line bg-ink px-2 py-2" value={draft.fade_in_segundos} onChange={(e) => setDraft({ ...draft, fade_in_segundos: Number(e.target.value) })} />
                <input type="number" step={0.1} className="w-full rounded-lg border border-line bg-ink px-2 py-2" value={draft.fade_out_segundos} onChange={(e) => setDraft({ ...draft, fade_out_segundos: Number(e.target.value) })} />
              </span>
            </label>
            <div className="md:col-span-2 space-y-2 rounded-2xl border border-line p-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={draft.revelacao_ativa} onChange={(e) => setDraft({ ...draft, revelacao_ativa: e.target.checked })} />
                Revelação final com imagem (ex.: o animal gerado por IA)
              </label>
              {draft.revelacao_ativa && (
                <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
                  <label className="text-sm text-mist">Título da cena
                    <input className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" maxLength={60} value={draft.titulo_revelacao} onChange={(e) => setDraft({ ...draft, titulo_revelacao: e.target.value })} />
                  </label>
                  <label className="text-sm text-mist">Duração (s)
                    <input type="number" min={0.5} max={20} step={0.5} className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.tempo_revelacao_segundos} onChange={(e) => setDraft({ ...draft, tempo_revelacao_segundos: Number(e.target.value) })} />
                  </label>
                  <label className="text-sm text-mist sm:col-span-2">Modelo do prompt de IA — {"{Categoria}"} = item sorteado, {"{Categoria:descricao}"} = descrição do item, {"{roleta}"} = descrição da roleta, {"{ficha}"} = todos os resultados descritos. Vazio = roleta + ficha
                    <textarea
                      className="mt-1 h-24 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm"
                      placeholder={draft.categoria_ids.length ? `Foto realista de um animal ${draft.categoria_ids.map((id) => `{${atributos.find((item) => item.id === id)?.titulo ?? "?"}}`).join(", ")}, fundo de natureza, 9:16` : "Foto realista de um animal {Habitat}, {Dieta}…"}
                      value={draft.prompt_revelacao ?? ""}
                      onChange={(e) => setDraft({ ...draft, prompt_revelacao: e.target.value || null })}
                    />
                  </label>
                  <p className="text-xs text-mist sm:col-span-2">A imagem é escolhida em cada take: monte o take, copie o prompt, gere a imagem e envie antes de gravar.</p>
                </div>
              )}
            </div>
            <TrackForm onChange={onChange} />
            {estimate && (
              <p className="md:col-span-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink">
                Duração estimada do vídeo: {estimate.tempoBase.toFixed(1)}s base · até {estimate.tempoMaximo.toFixed(1)}s com narração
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
        <TakePanel
          roleta={test}
          faixas={faixas}
          curva={curva}
          gravando={renderJob?.id === test.id && renderJob.progress < 1}
          onClose={() => setTest(null)}
          onRecord={(take) => {
            const roleta = test;
            setTest(null);
            void renderVideo(roleta, take);
          }}
        />
      )}
    </div>
  );
}

/** O rascunho leva o narrador escolhido até o take, mesmo antes de salvar a roleta. */
function narradorDoDraft(draft: Draft, narradores: ApiNarrador[]) {
  return draft.narrador_id ? narradores.find((narrador) => narrador.id === draft.narrador_id) ?? null : null;
}

function fromApi(roleta: ApiRoleta): Draft {
  return {
    id: roleta.id,
    nome_projeto: roleta.nome_projeto,
    descricao: roleta.descricao ?? "",
    cor_fundo_video: roleta.cor_fundo_video,
    cor_letra_global: roleta.cor_letra_global,
    tempo_giro_segundos: roleta.tempo_giro_segundos,
    tempo_transicao_segundos: roleta.tempo_transicao_segundos,
    tempo_ficha_final_segundos: roleta.tempo_ficha_final_segundos,
    tema: roleta.tema ?? "ANIME",
    modo_musica: roleta.modo_musica ?? "SEM",
    faixa_id: roleta.faixa_id ?? null,
    volume_musica: roleta.volume_musica ?? 0.45,
    fade_in_segundos: roleta.fade_in_segundos ?? 1.2,
    fade_out_segundos: roleta.fade_out_segundos ?? 1.4,
    estilo_tick: roleta.estilo_tick ?? "MADEIRA",
    volume_tick: roleta.volume_tick ?? 0.55,
    gap_tick_segundos: roleta.gap_tick_segundos ?? 0.055,
    estilo_selecao: roleta.estilo_selecao ?? "IMPACTO",
    volume_selecao: roleta.volume_selecao ?? 0.7,
    narrador_id: roleta.narrador_id ?? null,
    revelacao_ativa: roleta.revelacao_ativa ?? false,
    titulo_revelacao: roleta.titulo_revelacao ?? "E o resultado é…",
    prompt_revelacao: roleta.prompt_revelacao ?? null,
    tempo_revelacao_segundos: roleta.tempo_revelacao_segundos ?? 4.5,
    categoria_ids: roleta.categorias.map((categoria) => categoria.id),
  };
}

function withDraft(roleta: ApiRoleta, draft: Draft | null, narradores: ApiNarrador[] = []): ApiRoleta {
  if (!draft || draft.id !== roleta.id) return roleta;
  return {
    ...roleta,
    nome_projeto: draft.nome_projeto,
    descricao: draft.descricao,
    cor_fundo_video: draft.cor_fundo_video,
    cor_letra_global: draft.cor_letra_global,
    tempo_giro_segundos: draft.tempo_giro_segundos,
    tema: draft.tema,
    modo_musica: draft.modo_musica,
    faixa_id: draft.faixa_id,
    volume_musica: draft.volume_musica,
    fade_in_segundos: draft.fade_in_segundos,
    fade_out_segundos: draft.fade_out_segundos,
    estilo_tick: draft.estilo_tick,
    volume_tick: draft.volume_tick,
    gap_tick_segundos: draft.gap_tick_segundos,
    estilo_selecao: draft.estilo_selecao,
    volume_selecao: draft.volume_selecao,
    narrador_id: draft.narrador_id,
    narrador: narradorDoDraft(draft, narradores),
    revelacao_ativa: draft.revelacao_ativa,
    titulo_revelacao: draft.titulo_revelacao,
    prompt_revelacao: draft.prompt_revelacao,
    tempo_revelacao_segundos: draft.tempo_revelacao_segundos,
  };
}

function TrackForm({ onChange }: { onChange: () => Promise<void> }) {
  return (
    <form
      className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_5rem_auto_auto] md:col-span-2"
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

function fakeRoleta(draft: Draft, categorias: ApiCategoria[], narradores: ApiNarrador[] = []): ApiRoleta {
  return {
    id: draft.id ?? "draft",
    nome_projeto: draft.nome_projeto,
    descricao: draft.descricao,
    cor_fundo_video: draft.cor_fundo_video,
    cor_letra_global: draft.cor_letra_global,
    tempo_giro_segundos: draft.tempo_giro_segundos,
    tempo_transicao_segundos: draft.tempo_transicao_segundos,
    tempo_ficha_final_segundos: draft.tempo_ficha_final_segundos,
    tema: draft.tema,
    modo_musica: draft.modo_musica,
    faixa_id: draft.faixa_id,
    volume_musica: draft.volume_musica,
    fade_in_segundos: draft.fade_in_segundos,
    fade_out_segundos: draft.fade_out_segundos,
    estilo_tick: draft.estilo_tick,
    volume_tick: draft.volume_tick,
    gap_tick_segundos: draft.gap_tick_segundos,
    estilo_selecao: draft.estilo_selecao,
    volume_selecao: draft.volume_selecao,
    narrador_id: draft.narrador_id,
    narrador: narradorDoDraft(draft, narradores),
    revelacao_ativa: draft.revelacao_ativa,
    titulo_revelacao: draft.titulo_revelacao,
    prompt_revelacao: draft.prompt_revelacao,
    tempo_revelacao_segundos: draft.tempo_revelacao_segundos,
    categorias,
    duracao_estimada: { atributos: categorias.length, tempo_base_segundos: 0, tempo_maximo_segundos: 0 },
  };
}
