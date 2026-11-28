"use client";

import { useMemo, useState } from "react";
import { Clapperboard, Copy, Dices, ImagePlus, Play, Trash2, X } from "lucide-react";
import { api, toFaixa, toMeme, toRoleta, type ApiFaixa, type ApiMeme, type ApiRoleta } from "@/lib/api";
import { formatPeso, simular, textoRevelacao } from "@/lib/roulette/engine";
import type { OpcoesTake, Simulation } from "@/lib/roulette/types";
import { RouletteStage, unlockAudio } from "@/components/wheel/RouletteStage";

export type Take = { seed: number; opcoes: OpcoesTake };

const novaSeed = () => Math.floor(Math.random() * 1_000_000_000);

/**
 * Prévia de um take: mostra na hora o que a seed vai sortear, deixa trocar qualquer resultado
 * (e o meme de cada roleta), anexar a imagem da revelação e só então gravar o MP4 idêntico.
 */
export function TakePanel({
  roleta,
  memes,
  faixas,
  curva,
  gravando,
  onClose,
  onRecord,
}: {
  roleta: ApiRoleta;
  memes: ApiMeme[];
  faixas: ApiFaixa[];
  curva: number;
  gravando: boolean;
  onClose: () => void;
  onRecord: (take: Take) => void;
}) {
  const modelo = useMemo(() => toRoleta(roleta, curva), [roleta, curva]);
  const memeModels = useMemo(() => memes.map(toMeme), [memes]);
  const faixaModels = useMemo(() => faixas.map(toFaixa), [faixas]);
  const [seed, setSeed] = useState(novaSeed);
  const [forcados, setForcados] = useState<Record<string, string>>({});
  const [memesForcados, setMemesForcados] = useState<Record<string, string>>({});
  const [imagem, setImagem] = useState<string | null>(null);
  const [tocando, setTocando] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const opcoes = useMemo<OpcoesTake>(() => ({ forcados, memesForcados, imagemFinalUrl: imagem }), [forcados, memesForcados, imagem]);
  const resultado = useMemo<{ sim: Simulation | null; erro: string | null }>(() => {
    try {
      return { sim: simular(modelo, memeModels, seed, faixaModels, opcoes), erro: null };
    } catch (error) {
      return { sim: null, erro: error instanceof Error ? error.message : "Falha ao sortear." };
    }
  }, [modelo, memeModels, faixaModels, seed, opcoes]);
  const sim = resultado.sim;
  const prompt = sim && modelo.revelacaoAtiva ? textoRevelacao(modelo, sim.hits) : "";
  const fixados = Object.keys(forcados).length + Object.keys(memesForcados).length;

  function trocar<T extends Record<string, string>>(mapa: T, chave: string, valor: string) {
    const proximo: Record<string, string> = { ...mapa };
    if (valor) proximo[chave] = valor;
    else delete proximo[chave];
    return proximo;
  }

  function escolherItem(categoriaId: string, itemId: string) {
    setForcados((atual) => trocar(atual, categoriaId, itemId));
    // O meme fixado pertencia ao item anterior; volta ao sorteio.
    setMemesForcados((atual) => trocar(atual, categoriaId, ""));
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
            memes={memeModels}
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
              <button className="rounded-xl border border-line px-3 py-2 text-sm text-mist" onClick={() => { setForcados({}); setMemesForcados({}); setTocando(0); }}>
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
                  const pool = hit.item.memeTag ? memeModels.filter((meme) => meme.tags.includes(hit.item.memeTag!)) : [];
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
                      {pool.length > 0 && (
                        <select
                          className="mt-1 w-full rounded-lg border border-line bg-ink px-2 py-1.5 text-xs text-mist"
                          value={memesForcados[categoria.id] ?? ""}
                          onChange={(event) => { setMemesForcados((atual) => trocar(atual, categoria.id, event.target.value)); setTocando(0); }}
                        >
                          <option value="">🎲 Meme sorteado · {memesForcados[categoria.id] ? "desligado" : hit.meme?.titulo ?? "nenhum"}</option>
                          {pool.map((meme) => <option key={meme.id} value={meme.id}>😂 {meme.titulo}</option>)}
                        </select>
                      )}
                    </li>
                  );
                })}
              </ul>

              <p className="rounded-xl bg-ink px-3 py-2 text-sm">
                Rank <b>{sim.rank}</b> · poder {formatPeso(sim.poderTotal)} · {sim.duracaoExata.toFixed(1)}s
                {sim.faixa ? ` · música ${sim.faixa.nome}` : ""}
              </p>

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
              onClick={() => onRecord({ seed, opcoes })}
            >
              <Clapperboard size={16} /> {gravando ? "Gravando…" : "Gravar este take (MP4)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
