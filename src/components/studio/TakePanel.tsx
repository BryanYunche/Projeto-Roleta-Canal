"use client";

import { useMemo, useState } from "react";
import { Clapperboard, Copy, Dices, ImagePlus, Mic, Play, RefreshCw, Trash2, Wand2, X } from "lucide-react";
import { api, toFaixa, toRoleta, type ApiFaixa, type ApiRoleta, type ApiTake } from "@/lib/api";
import { assinaturaTake, formatPeso, simular, textoRevelacao, tituloCurto } from "@/lib/roulette/engine";
import { EMOCOES, type Emocao, type FalaNarracao, type Narracao, type OpcoesTake, type Simulation } from "@/lib/roulette/types";
import { RouletteStage, unlockAudio } from "@/components/wheel/RouletteStage";

export type Take = { seed: number; opcoes: OpcoesTake; takeId?: string | null };

const novaSeed = () => Math.floor(Math.random() * 1_000_000_000);

/**
 * Prévia de um take: mostra na hora o que a seed vai sortear, deixa trocar qualquer resultado,
 * escrever a narração, anexar a imagem da revelação e só então gravar o MP4 idêntico.
 */
export function TakePanel({
  roleta,
  faixas,
  curva,
  gravando,
  onClose,
  onRecord,
}: {
  roleta: ApiRoleta;
  faixas: ApiFaixa[];
  curva: number;
  gravando: boolean;
  onClose: () => void;
  onRecord: (take: Take) => void;
}) {
  const modelo = useMemo(() => toRoleta(roleta, curva), [roleta, curva]);
  const faixaModels = useMemo(() => faixas.map(toFaixa), [faixas]);
  const [seed, setSeed] = useState(novaSeed);
  const [forcados, setForcados] = useState<Record<string, string>>({});
  const [imagem, setImagem] = useState<string | null>(null);
  const [tocando, setTocando] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [narracao, setNarracao] = useState<Narracao | null>(null);
  const [takeId, setTakeId] = useState<string | null>(null);
  const assinatura = assinaturaTake(seed, { forcados });
  // Um roteiro escrito para outro resultado não entra no vídeo (fica marcado como desatualizado).
  const narracaoValida = narracao && narracao.assinatura === assinatura && narracao.narradorId === modelo.narrador?.id ? narracao : null;
  const opcoes = useMemo<OpcoesTake>(
    () => ({ forcados, imagemFinalUrl: imagem, narracao: narracaoValida }),
    [forcados, imagem, narracaoValida],
  );

  /** Salva (ou atualiza) o take no banco: o roteiro, as vozes e o render trabalham sobre ele. */
  async function salvarTake(narracaoParaSalvar: Narracao | null = narracaoValida) {
    const corpo = JSON.stringify({ seed, forcados, imagem_final_url: imagem, narracao: narracaoParaSalvar });
    const data = takeId
      ? await api<{ take: ApiTake }>(`/api/v1/takes/${takeId}`, { method: "PUT", body: corpo })
      : await api<{ take: ApiTake }>(`/api/v1/roulettes/${roleta.id}/takes`, { method: "POST", body: corpo });
    setTakeId(data.take.id);
    return data.take;
  }
  const resultado = useMemo<{ sim: Simulation | null; erro: string | null }>(() => {
    try {
      return { sim: simular(modelo, seed, faixaModels, opcoes), erro: null };
    } catch (error) {
      return { sim: null, erro: error instanceof Error ? error.message : "Falha ao sortear." };
    }
  }, [modelo, faixaModels, seed, opcoes]);
  const sim = resultado.sim;
  const prompt = sim && modelo.revelacaoAtiva ? textoRevelacao(modelo, sim.hits) : "";
  const fixados = Object.keys(forcados).length;

  function trocar<T extends Record<string, string>>(mapa: T, chave: string, valor: string) {
    const proximo: Record<string, string> = { ...mapa };
    if (valor) proximo[chave] = valor;
    else delete proximo[chave];
    return proximo;
  }

  function escolherItem(categoriaId: string, itemId: string) {
    setForcados((atual) => trocar(atual, categoriaId, itemId));
    setTocando(0);
  }

  async function enviarImagem(file: File) {
    setEnviando(true);
    setAviso(null);
    try {
      const form = new FormData();
      form.set("file", file);
      const data = await api<{ url: string }>("/api/v1/uploads", { method: "POST", body: form });
      setImagem(data.url);
      setTocando(0);
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Falha ao enviar a imagem.");
    } finally {
      setEnviando(false);
    }
  }

  async function copiar(texto: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso(`${rotulo} copiado.`);
    } catch {
      setAviso("Não deu para copiar; selecione o texto e copie à mão.");
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div
        className="flex max-h-[94vh] w-full max-w-6xl flex-col gap-4 overflow-y-auto rounded-2xl border border-line bg-panel p-4 lg:flex-row lg:overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center">
          <RouletteStage
            key={tocando}
            roleta={modelo}
            faixas={faixaModels}
            seed={seed}
            opcoes={opcoes}
            autoPlay={tocando > 0}
            className="h-[60vh] w-auto rounded-2xl lg:h-[86vh]"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:overflow-y-auto lg:pr-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-mist">Take</p>
              <h2 className="font-display text-2xl">{roleta.nome_projeto}</h2>
            </div>
            <button className="rounded-full border border-line p-2" onClick={onClose} aria-label="Fechar">
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-mist">Seed
              <input
                type="number"
                min={0}
                className="mt-1 block w-36 rounded-lg border border-line bg-ink px-2 py-2 text-sm text-stone-100"
                value={seed}
                onChange={(event) => { setSeed(Math.max(0, Math.floor(Number(event.target.value) || 0))); setTocando(0); }}
              />
            </label>
            <button className="rounded-lg border border-line p-2" title="Copiar seed" onClick={() => void copiar(String(seed), "Seed")}>
              <Copy size={16} />
            </button>
            <button className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm" onClick={() => { setSeed(novaSeed()); setTocando(0); }}>
              <Dices size={16} /> Sortear de novo
            </button>
            {fixados > 0 && (
              <button className="rounded-xl border border-line px-3 py-2 text-sm text-mist" onClick={() => { setForcados({}); setTocando(0); }}>
                Limpar escolhas ({fixados})
              </button>
            )}
          </div>

          {resultado.erro && <p className="rounded-xl border border-red-900 px-3 py-2 text-sm text-red-200">{resultado.erro}</p>}

          {sim && (
            <>
              <ul className="space-y-2">
                {sim.hits.map((hit) => {
                  const categoria = hit.categoria;
                  const fixo = Boolean(forcados[categoria.id]);
                  return (
                    <li key={categoria.id} className={`rounded-xl border px-3 py-2 ${fixo ? "border-ember" : "border-line"}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm" style={{ color: categoria.corDestaque }}>{categoria.icone} {categoria.titulo}</span>
                        <span className="text-xs text-mist">+{formatPeso(hit.item.peso)} · {(hit.item.proporcao * 100).toFixed(1)}%</span>
                      </div>
                      <select
                        className="mt-1 w-full rounded-lg border border-line bg-ink px-2 py-2 text-sm"
                        value={forcados[categoria.id] ?? ""}
                        onChange={(event) => escolherItem(categoria.id, event.target.value)}
                      >
                        <option value="">🎲 Sorteio · {fixo ? "desligado" : hit.item.nome}</option>
                        {categoria.itens.map((item) => (
                          <option key={item.id} value={item.id}>📌 {item.nome} ({(item.proporcao * 100).toFixed(1)}%)</option>
                        ))}
                      </select>
                      {hit.item.descricao && <p className="mt-1 text-xs text-mist">{hit.item.descricao}</p>}
                    </li>
                  );
                })}
              </ul>

              <p className="rounded-xl bg-ink px-3 py-2 text-sm">
                Rank <b>{sim.rank}</b> · poder {formatPeso(sim.poderTotal)} · {sim.duracaoExata.toFixed(1)}s
                {sim.faixa ? ` · música ${sim.faixa.nome}` : ""}
              </p>

              {modelo.narrador ? (
                <SecaoNarracao
                  narradorId={modelo.narrador.id}
                  narradorNome={modelo.narrador.nome}
                  vozPropria={Boolean(modelo.narrador.vozRefUrl) || modelo.narrador.motorVoz === "emocao" || modelo.narrador.motorVoz === "gemini"}
                  sim={sim}
                  narracao={narracao}
                  desatualizada={Boolean(narracao && !narracaoValida)}
                  onNarracao={(nova) => { setNarracao(nova); setTocando(0); }}
                  salvarTake={salvarTake}
                  aviso={setAviso}
                />
              ) : (
                <p className="text-xs text-mist">Escolha um narrador no formulário da roleta para ter voz, legenda e reações.</p>
              )}

              {modelo.revelacaoAtiva ? (
                <div className="space-y-2 rounded-xl border border-line p-3">
                  <p className="text-sm font-semibold">Revelação final (imagem de IA)</p>
                  <label className="block text-xs text-mist">Prompt pronto com os resultados deste take
                    <textarea readOnly className="mt-1 h-24 w-full rounded-lg border border-line bg-ink px-2 py-2 text-sm text-stone-100" value={prompt} />
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm" onClick={() => void copiar(prompt, "Prompt")}>
                      <Copy size={14} /> Copiar prompt
                    </button>
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
                      <ImagePlus size={14} /> {enviando ? "Enviando…" : imagem ? "Trocar imagem" : "Enviar imagem"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={enviando}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) void enviarImagem(file);
                        }}
                      />
                    </label>
                    {imagem && (
                      <button className="flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-sm text-mist" onClick={() => { setImagem(null); setTocando(0); }}>
                        <Trash2 size={14} /> Tirar
                      </button>
                    )}
                  </div>
                  {imagem ? (
                    <img src={imagem} alt="Imagem da revelação" className="max-h-40 rounded-lg border border-line" />
                  ) : (
                    <p className="text-xs text-mist">Sem imagem, o vídeo termina na ficha. Os resultados mudam o prompt: fixe o take antes de gerar a imagem.</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-mist">Para mostrar uma imagem de IA no fim, ative a “Revelação final” na edição da roleta.</p>
              )}
            </>
          )}

          {aviso && <p className="text-xs text-mist">{aviso}</p>}

          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <button
              disabled={!sim}
              className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50"
              onClick={() => { unlockAudio(); setTocando((n) => n + 1); }}
            >
              <Play size={16} /> {tocando > 0 ? "Assistir de novo" : "Assistir"}
            </button>
            <button
              disabled={!sim || gravando}
              className="flex items-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50"
              onClick={async () => {
                try {
                  const salvo = narracaoValida ? await salvarTake(narracaoValida) : null;
                  onRecord({ seed, opcoes, takeId: salvo?.id ?? null });
                } catch (error) {
                  setAviso(error instanceof Error ? error.message : "Falha ao salvar o take.");
                }
              }}
            >
              <Clapperboard size={16} /> {gravando ? "Gravando…" : "Gravar este take (MP4)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const ROTULO_MOMENTO: Record<FalaNarracao["momento"], string> = { abertura: "Abertura", antecipacao: "Antecipação", reacao: "Reação", final: "Final" };

function SecaoNarracao({
  narradorId,
  narradorNome,
  vozPropria,
  sim,
  narracao,
  desatualizada,
  onNarracao,
  salvarTake,
  aviso,
}: {
  narradorId: string;
  narradorNome: string;
  vozPropria: boolean;
  sim: Simulation;
  narracao: Narracao | null;
  desatualizada: boolean;
  onNarracao: (narracao: Narracao | null) => void;
  salvarTake: (narracao?: Narracao | null) => Promise<ApiTake>;
  aviso: (texto: string | null) => void;
}) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [progresso, setProgresso] = useState<{ valor: number; texto: string } | null>(null);

  function titulo(fala: FalaNarracao) {
    if (fala.index === undefined) return ROTULO_MOMENTO[fala.momento];
    const hit = sim.hits[fala.index];
    return `${ROTULO_MOMENTO[fala.momento]} · ${hit ? tituloCurto(hit.categoria.titulo) : `giro ${fala.index + 1}`}`;
  }

  function editar(index: number, patch: Partial<FalaNarracao>) {
    if (!narracao) return;
    const falas = narracao.falas.map((fala, i) => {
      if (i !== index) return fala;
      // Texto novo pede voz nova.
      const limpar = patch.texto !== undefined && patch.texto !== fala.texto;
      return { ...fala, ...patch, ...(limpar ? { audioUrl: null, duracaoMs: null, envelope: null, boca: null } : {}) };
    });
    onNarracao({ ...narracao, falas });
  }

  async function gerarRoteiro(refazer?: Pick<FalaNarracao, "momento" | "index">) {
    setOcupado(refazer ? `${refazer.momento}-${refazer.index ?? ""}` : "roteiro");
    aviso(refazer ? null : `${narradorNome} está assistindo o take e escrevendo as falas…`);
    try {
      const take = await salvarTake(refazer ? narracao : null);
      const data = await api<{ take: ApiTake }>(`/api/v1/takes/${take.id}/script`, {
        method: "POST",
        body: JSON.stringify({ narrador_id: narradorId, ...(refazer ? { refazer, falas: narracao?.falas ?? [] } : {}) }),
      });
      onNarracao(data.take.narracao);
      aviso(null);
    } catch (error) {
      aviso(error instanceof Error ? error.message : "Falha ao escrever o roteiro.");
    } finally {
      setOcupado(null);
    }
  }

  /** Abre as falas vazias (abertura, antecipação e reação de cada giro, final) para você escrever. */
  async function escreverAMao() {
    setOcupado("esqueleto");
    aviso(null);
    try {
      const take = await salvarTake(null);
      const data = await api<{ take: ApiTake }>(`/api/v1/takes/${take.id}/script`, {
        method: "POST",
        body: JSON.stringify({ narrador_id: narradorId, modo: "esqueleto" }),
      });
      onNarracao(data.take.narracao);
    } catch (error) {
      aviso(error instanceof Error ? error.message : "Falha ao abrir o roteiro.");
    } finally {
      setOcupado(null);
    }
  }

  async function gerarVozes() {
    if (!narracao) return;
    setOcupado("vozes");
    aviso(null);
    try {
      const take = await salvarTake(narracao);
      const response = await fetch(`/api/v1/takes/${take.id}/voices`, { method: "POST", headers: { Accept: "application/x-ndjson" } });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Falha ao gerar as vozes.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fim = false;
      while (!fim) {
        const pedaco = await reader.read();
        fim = pedaco.done;
        buffer += decoder.decode(pedaco.value ?? new Uint8Array(), { stream: !pedaco.done });
        const linhas = buffer.split("\n");
        buffer = linhas.pop() ?? "";
        for (const linha of linhas) {
          if (!linha.trim()) continue;
          const evento = JSON.parse(linha) as { progress?: number; label?: string; error?: string; take?: ApiTake | null; segundos?: number };
          if (evento.error) throw new Error(evento.error);
          if (typeof evento.progress === "number") setProgresso({ valor: evento.progress, texto: `${evento.label ?? ""}${evento.segundos ? ` · última em ${Math.round(evento.segundos)} s` : ""}` });
          if (evento.take?.narracao) onNarracao(evento.take.narracao);
        }
      }
    } catch (error) {
      aviso(error instanceof Error ? error.message : "Falha ao gerar as vozes.");
    } finally {
      setOcupado(null);
      setProgresso(null);
    }
  }

  const semVoz = narracao?.falas.filter((fala) => fala.texto.trim() && !fala.audioUrl).length ?? 0;

  return (
    <div className="space-y-2 rounded-xl border border-ember/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold"><Mic size={14} className="mr-1 inline" /> Narração · {narradorNome}</p>
        <span className="flex flex-wrap gap-2">
          {!narracao && (
            <button disabled={Boolean(ocupado)} onClick={() => void escreverAMao()} className="flex items-center gap-2 rounded-xl border border-line px-3 py-1.5 text-sm text-stone-200 disabled:opacity-50">
              {ocupado === "esqueleto" ? "Abrindo…" : "Escrever à mão"}
            </button>
          )}
          <button disabled={Boolean(ocupado)} onClick={() => void gerarRoteiro()} className="flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50">
            <Wand2 size={14} /> {ocupado === "roteiro" ? "Escrevendo…" : narracao ? "Reescrever roteiro" : "Gerar roteiro"}
          </button>
        </span>
      </div>
      {desatualizada && <p className="rounded-lg bg-amber-500/15 px-2 py-1 text-xs text-amber-200">O resultado mudou depois do roteiro. Gere de novo para o narrador reagir a este take.</p>}
      {!narracao && <p className="text-xs text-mist">Escreva à mão ou peça ao Claude: abertura, antecipação e reação para cada giro, e o final.</p>}
      {narracao && (
        <ul className="space-y-1.5">
          {narracao.falas.map((fala, index) => {
            const chave = `${fala.momento}-${fala.index ?? ""}`;
            return (
              <li key={chave} className="rounded-lg bg-ink p-2">
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-mist">
                  <span>{titulo(fala)}</span>
                  <span className="flex items-center gap-1">
                    <select className="rounded border border-line bg-panel px-1 py-0.5 text-xs" value={fala.emocao} onChange={(e) => editar(index, { emocao: e.target.value as Emocao })}>
                      {EMOCOES.map((emocao) => <option key={emocao} value={emocao}>{emocao}</option>)}
                    </select>
                    <button title="Reescrever só esta fala" disabled={Boolean(ocupado)} onClick={() => void gerarRoteiro({ momento: fala.momento, index: fala.index })} className="rounded border border-line p-1 disabled:opacity-40">
                      <RefreshCw size={11} className={ocupado === chave ? "animate-spin" : ""} />
                    </button>
                    {fala.audioUrl && <button title="Ouvir" onClick={() => void new Audio(fala.audioUrl!).play()} className="rounded border border-line p-1"><Play size={11} /></button>}
                  </span>
                </div>
                <textarea rows={2} maxLength={400} className="w-full resize-y rounded border border-line bg-panel px-2 py-1 text-sm" value={fala.texto} onChange={(e) => editar(index, { texto: e.target.value })} />
              </li>
            );
          })}
        </ul>
      )}
      {narracao && (
        <div className="space-y-1">
          <button disabled={Boolean(ocupado)} onClick={() => void gerarVozes()} className="flex items-center gap-2 rounded-xl border border-line px-3 py-1.5 text-sm disabled:opacity-50">
            <Mic size={14} /> {ocupado === "vozes" ? "Gerando vozes…" : semVoz ? `Gerar vozes (${semVoz} falas)` : "Atualizar vozes"}
          </button>
          {!vozPropria && <p className="text-xs text-mist">Usando a voz padrão (rápida, para testar). Grave a sua na aba Narrador e clique aqui de novo para refazer as falas com ela.</p>}
          {progresso && (
            <div>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink"><div className="h-full bg-ember transition-[width]" style={{ width: `${Math.round(progresso.valor * 100)}%` }} /></div>
              <p className="mt-1 text-xs text-mist">{progresso.texto}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
