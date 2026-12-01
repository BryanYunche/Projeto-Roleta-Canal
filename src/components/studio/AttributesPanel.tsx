"use client";

import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { api, type ApiCategoria } from "@/lib/api";
import { FONT_OPTIONS } from "@/lib/fonts";
import { LIMITE_ROTULO, coresSolidas } from "@/lib/color/shade";
import { decorateItems } from "@/lib/roulette/engine";

type DraftItem = {
  id?: string;
  nome: string;
  descricao: string;
  cor_fundo: string;
  cor_letra: string;
  tipo_letra: string;
  peso: number;
};

type Draft = {
  id?: string;
  titulo: string;
  descricao: string;
  icone: string;
  cor_destaque: string;
  itens: DraftItem[];
};

const blankItem = (): DraftItem => ({
  nome: "Novo item",
  descricao: "",
  cor_fundo: "#b45309",
  cor_letra: "#fff8ee",
  tipo_letra: "Inter",
  peso: 10,
});

export function AttributesPanel({
  atributos,
  curva,
  onCurva,
  onChange,
}: {
  atributos: ApiCategoria[];
  curva: number;
  onCurva: (curva: number) => Promise<void>;
  onChange: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft | null>(atributos[0] ? fromApi(atributos[0]) : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [valorCurva, setValorCurva] = useState(curva);
  const esperado = useRef<number | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (esperado.current === null || curva === esperado.current) {
      setValorCurva(curva);
      if (curva === esperado.current) esperado.current = null;
    }
  }, [curva]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const tons = useMemo(() => (draft ? coresSolidas(draft.itens.length) : []), [draft]);

  const live = useMemo(() => {
    if (!draft || draft.itens.length === 0) return [];
    try {
      return decorateItems(
        draft.itens.map((item, index) => ({
          id: item.id ?? String(index),
          nome: item.nome,
          corFundo: item.cor_fundo,
          corLetra: item.cor_letra,
          tipoLetra: item.tipo_letra,
          peso: Number(item.peso) || 0.0001,
        })),
        valorCurva,
      );
    } catch {
      return [];
    }
  }, [draft, valorCurva]);

  function mudarCurva(valor: number) {
    setValorCurva(valor);
    esperado.current = valor;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void onCurva(valor);
    }, 280);
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    setMessage(null);
    try {
      const payload = {
        ...draft,
        itens: draft.itens.map((item) => ({ ...item, peso: Number(item.peso) })),
      };
      if (draft.id) await api(`/api/v1/attributes/${draft.id}`, { method: "PUT", body: JSON.stringify(payload) });
      else {
        const created = await api<{ atributo: ApiCategoria }>("/api/v1/attributes", { method: "POST", body: JSON.stringify(payload) });
        setDraft(fromApi(created.atributo));
      }
      setMessage("Categoria salva.");
      await onChange();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao salvar.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Excluir esta categoria e os itens dela?")) return;
    await api(`/api/v1/attributes/${id}`, { method: "DELETE" });
    setDraft(null);
    await onChange();
  }

  const maior = live.reduce((max, item) => Math.max(max, item.proporcao), 0);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-panel p-4 shadow-glow">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg text-stone-50">Curva da sorte</h2>
            <p className="mt-1 max-w-2xl text-sm text-mist">
              Vale para todos os atributos. 0 deixa cada valor com a mesma chance. 50 mantém a relação atual com o peso. 100 favorece ainda mais os comuns.
            </p>
          </div>
          <p className="font-display text-3xl text-ember">{valorCurva}</p>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={valorCurva}
          aria-label="Curva da sorte"
          className="mt-4 w-full accent-ember"
          onChange={(event) => mudarCurva(Number(event.target.value))}
        />
        <div className="mt-1 flex justify-between text-xs text-mist">
          <span>0 · chances iguais</span>
          <span>50 · relação atual</span>
          <span>100 · comuns em alta</span>
        </div>
        <div className="mt-4 space-y-2">
          {live.length === 0 && <p className="text-sm text-mist">Escolha um atributo para ver a distribuição.</p>}
          {live.map((item) => (
            <div key={item.id} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-2 text-sm">
              <span className="truncate text-stone-200" title={item.nome}>{item.nome}</span>
              <div className="h-3 overflow-hidden rounded-full bg-ink">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${maior > 0 ? (item.proporcao / maior) * 100 : 0}%`, background: item.corFundo }}
                />
              </div>
              <span className="text-right tabular-nums text-ember">{(item.proporcao * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-2">
        <button
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink"
          onClick={() => setDraft({ titulo: "Nova categoria", descricao: "", icone: "✨", cor_destaque: "#e39b45", itens: [blankItem()] })}
        >
          <Plus size={16} /> Nova categoria
        </button>
        {atributos.map((categoria) => (
          <button
            key={categoria.id}
            onClick={() => setDraft(fromApi(categoria))}
            className={`block w-full rounded-xl border px-3 py-2 text-left text-sm ${draft?.id === categoria.id ? "border-ember bg-ember/10" : "border-line bg-panel"}`}
          >
            <span className="mr-2">{categoria.icone}</span>
            {categoria.titulo}
          </button>
        ))}
      </aside>
      {draft ? (
        <section className="rounded-2xl border border-line bg-panel p-4 shadow-glow">
          <div className="grid gap-3 md:grid-cols-[1fr_90px_140px]">
            <label className="text-sm text-mist">Título
              <input className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.titulo} onChange={(e) => setDraft({ ...draft, titulo: e.target.value })} />
            </label>
            <label className="text-sm text-mist">Ícone
              <input className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={draft.icone} onChange={(e) => setDraft({ ...draft, icone: e.target.value })} />
            </label>
            <label className="text-sm text-mist">Cor do título
              <span className="mt-1 flex items-center gap-2">
                <input type="color" value={toColor(draft.cor_destaque)} onChange={(e) => setDraft({ ...draft, cor_destaque: e.target.value })} />
                <input className="w-full rounded-lg border border-line bg-ink px-2 py-2" value={draft.cor_destaque} onChange={(e) => setDraft({ ...draft, cor_destaque: e.target.value })} />
              </span>
            </label>
          </div>
          <label className="mt-3 block text-sm text-mist">Descrição do atributo — o que ele define (entra no prompt da imagem de IA)
            <textarea
              maxLength={300}
              placeholder="Ex.: A espécie jogável do personagem, que define aparência, tamanho e traços físicos."
              className="mt-1 h-16 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm"
              value={draft.descricao}
              onChange={(e) => setDraft({ ...draft, descricao: e.target.value })}
            />
          </label>
          <p className="mt-3 text-sm text-mist">Cada fatia usa uma cor sólida. A mesma cor entra no máximo duas vezes.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-mist">
                <tr>
                  <th className="pb-2">Item e descrição</th>
                  <th>Peso</th>
                  <th>Fatia</th>
                  <th>Fonte</th>
                  <th>Chance</th>
                  <th>Ângulo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {draft.itens.map((item, index) => {
                  const calc = live[index];
                  const tom = tons[index];
                  return (
                    <tr key={item.id ?? index} className="border-t border-line">
                      <td className="py-2 pr-2">
                        <input maxLength={LIMITE_ROTULO} className="w-full rounded-lg border border-line bg-ink px-2 py-1" value={item.nome} onChange={(e) => patchItem(setDraft, index, { nome: [...e.target.value].slice(0, LIMITE_ROTULO).join("") })} />
                        <textarea
                          rows={1}
                          maxLength={300}
                          placeholder="Descrição visual (ex.: asas brancas de anjo com aura sagrada)"
                          className="mt-1 w-full resize-y rounded-lg border border-line bg-ink px-2 py-1 text-xs text-mist"
                          value={item.descricao}
                          onChange={(e) => patchItem(setDraft, index, { descricao: e.target.value })}
                        />
                      </td>
                      <td className="pr-2">
                        <input type="number" min={0.1} step={0.1} className="w-20 rounded-lg border border-line bg-ink px-2 py-1" value={item.peso} onChange={(e) => patchItem(setDraft, index, { peso: Number(e.target.value) })} />
                      </td>
                      <td className="pr-2">
                        <span
                          className="inline-flex h-8 min-w-14 items-center justify-center rounded-lg px-2 text-xs font-semibold"
                          style={{ background: tom?.corFundo ?? "#b45309", color: tom?.corLetra ?? "#111111" }}
                        >
                          Aa
                        </span>
                      </td>
                      <td className="pr-2">
                        <select className="rounded-lg border border-line bg-ink px-2 py-1" value={item.tipo_letra} onChange={(e) => patchItem(setDraft, index, { tipo_letra: e.target.value })}>
                          {(FONT_OPTIONS.some((font) => font.name === item.tipo_letra) ? FONT_OPTIONS : [{ name: item.tipo_letra }, ...FONT_OPTIONS]).map((font) => <option key={font.name}>{font.name}</option>)}
                        </select>
                      </td>
                      <td className="pr-2 text-ember">{calc ? `${(calc.proporcao * 100).toFixed(2)}%` : "—"}</td>
                      <td className="pr-2">{calc ? `${calc.angulo.toFixed(1)}°` : "—"}</td>
                      <td>
                        <button className="text-mist hover:text-red-300" onClick={() => setDraft({ ...draft, itens: draft.itens.filter((_, i) => i !== index) })}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {message && <p className="mt-3 text-sm text-mist">{message}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="rounded-xl border border-line px-3 py-2 text-sm" onClick={() => setDraft({ ...draft, itens: [...draft.itens, blankItem()] })}>Adicionar item</button>
            <button disabled={busy} className="flex items-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50" onClick={() => void save()}>
              <Save size={16} /> Salvar
            </button>
            {draft.id && (
              <button className="rounded-xl border border-red-900 px-3 py-2 text-sm text-red-200" onClick={() => void remove(draft.id!)}>Excluir categoria</button>
            )}
          </div>
        </section>
      ) : (
        <p className="text-mist">Escolha ou crie uma categoria.</p>
      )}
    </div>
    </div>
  );
}

function fromApi(categoria: ApiCategoria): Draft {
  return {
    id: categoria.id,
    titulo: categoria.titulo,
    descricao: categoria.descricao ?? "",
    icone: categoria.icone,
    cor_destaque: categoria.cor_destaque,
    itens: categoria.itens.map((item) => ({
      id: item.id,
      nome: item.nome,
      descricao: item.descricao ?? "",
      cor_fundo: item.cor_fundo,
      cor_letra: item.cor_letra,
      tipo_letra: item.tipo_letra,
      peso: item.peso,
    })),
  };
}

function patchItem(setDraft: Dispatch<SetStateAction<Draft | null>>, index: number, patch: Partial<DraftItem>) {
  setDraft((current) => current ? { ...current, itens: current.itens.map((item, i) => i === index ? { ...item, ...patch } : item) } : current);
}

function toColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#e39b45";
}
