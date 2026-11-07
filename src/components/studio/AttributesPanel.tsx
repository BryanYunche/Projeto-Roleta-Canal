"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { api, type ApiCategoria } from "@/lib/api";
import { decorateItems } from "@/lib/roulette/engine";

const FONTS = ["Inter", "Cinzel", "Montserrat", "Georgia"];
const TAGS = ["", "engraçado", "triste", "surpreso", "ansioso", "sortudo", "azarado", "epico"];

type DraftItem = {
  id?: string;
  nome: string;
  cor_fundo: string;
  cor_letra: string;
  tipo_letra: string;
  peso: number;
  meme_tag: string;
};

type Draft = {
  id?: string;
  titulo: string;
  icone: string;
  cor_destaque: string;
  itens: DraftItem[];
};

const blankItem = (): DraftItem => ({
  nome: "Novo item",
  cor_fundo: "#b45309",
  cor_letra: "#fff8ee",
  tipo_letra: "Inter",
  peso: 10,
  meme_tag: "",
});

export function AttributesPanel({ atributos, onChange }: { atributos: ApiCategoria[]; onChange: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft | null>(atributos[0] ? fromApi(atributos[0]) : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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
          memeTag: item.meme_tag || null,
        })),
      );
    } catch {
      return [];
    }
  }, [draft]);

  async function save() {
    if (!draft) return;
    setBusy(true);
    setMessage(null);
    try {
      const payload = {
        ...draft,
        itens: draft.itens.map((item) => ({ ...item, meme_tag: item.meme_tag || null, peso: Number(item.peso) })),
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

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-2">
        <button
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink"
          onClick={() => setDraft({ titulo: "Nova categoria", icone: "✨", cor_destaque: "#e39b45", itens: [blankItem()] })}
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
            <label className="text-sm text-mist">Destaque
              <span className="mt-1 flex items-center gap-2">
                <input type="color" value={toColor(draft.cor_destaque)} onChange={(e) => setDraft({ ...draft, cor_destaque: e.target.value })} />
                <input className="w-full rounded-lg border border-line bg-ink px-2 py-2" value={draft.cor_destaque} onChange={(e) => setDraft({ ...draft, cor_destaque: e.target.value })} />
              </span>
            </label>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-mist">
                <tr>
                  <th className="pb-2">Item</th>
                  <th>Peso</th>
                  <th>Cores</th>
                  <th>Fonte</th>
                  <th>Meme</th>
                  <th>Chance</th>
                  <th>Ângulo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {draft.itens.map((item, index) => {
                  const calc = live[index];
                  return (
                    <tr key={item.id ?? index} className="border-t border-line">
                      <td className="py-2 pr-2">
                        <input className="w-full rounded-lg border border-line bg-ink px-2 py-1" value={item.nome} onChange={(e) => patchItem(setDraft, index, { nome: e.target.value })} />
                      </td>
                      <td className="pr-2">
                        <input type="number" min={0.1} step={0.1} className="w-20 rounded-lg border border-line bg-ink px-2 py-1" value={item.peso} onChange={(e) => patchItem(setDraft, index, { peso: Number(e.target.value) })} />
                      </td>
                      <td className="pr-2">
                        <span className="flex gap-1">
                          <input type="color" value={toColor(item.cor_fundo)} onChange={(e) => patchItem(setDraft, index, { cor_fundo: e.target.value })} title="Fundo" />
                          <input type="color" value={toColor(item.cor_letra)} onChange={(e) => patchItem(setDraft, index, { cor_letra: e.target.value })} title="Letra" />
                        </span>
                      </td>
                      <td className="pr-2">
                        <select className="rounded-lg border border-line bg-ink px-2 py-1" value={item.tipo_letra} onChange={(e) => patchItem(setDraft, index, { tipo_letra: e.target.value })}>
                          {FONTS.map((font) => <option key={font}>{font}</option>)}
                        </select>
                      </td>
                      <td className="pr-2">
                        <select className="rounded-lg border border-line bg-ink px-2 py-1" value={item.meme_tag} onChange={(e) => patchItem(setDraft, index, { meme_tag: e.target.value })}>
                          {TAGS.map((tag) => <option key={tag || "nenhum"} value={tag}>{tag || "nenhum"}</option>)}
                        </select>
                      </td>
                      <td className="pr-2 text-ember">{calc ? `${(calc.chance * 100).toFixed(2)}%` : "—"}</td>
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
  );
}

function fromApi(categoria: ApiCategoria): Draft {
  return {
    id: categoria.id,
    titulo: categoria.titulo,
    icone: categoria.icone,
    cor_destaque: categoria.cor_destaque,
    itens: categoria.itens.map((item) => ({
      id: item.id,
      nome: item.nome,
      cor_fundo: item.cor_fundo,
      cor_letra: item.cor_letra,
      tipo_letra: item.tipo_letra,
      peso: item.peso,
      meme_tag: item.meme_tag ?? "",
    })),
  };
}

function patchItem(setDraft: Dispatch<SetStateAction<Draft | null>>, index: number, patch: Partial<DraftItem>) {
  setDraft((current) => current ? { ...current, itens: current.itens.map((item, i) => i === index ? { ...item, ...patch } : item) } : current);
}

function toColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#e39b45";
}
