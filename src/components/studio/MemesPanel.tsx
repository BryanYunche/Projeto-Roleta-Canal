"use client";

import { useRef, useState, type FormEvent } from "react";
import { api, type ApiMeme } from "@/lib/api";

const SUGGESTED = ["comum", "incomum", "lendario", "mitico", "aura", "ego", "engraçado", "triste", "surpreso", "ansioso", "sortudo", "azarado"];
const INPUT = "w-full rounded-lg border border-line bg-ink px-3 py-2";

type Draft = {
  titulo: string;
  url: string;
  tipo: ApiMeme["tipo_midia"];
  tags: string[];
  custom: string;
  audioUrl: string;
  audioDurationMs: number | null;
  duration: number;
};

const EMPTY: Draft = {
  titulo: "",
  url: "",
  tipo: "IMAGE",
  tags: ["engraçado"],
  custom: "",
  audioUrl: "",
  audioDurationMs: null,
  duration: 3500,
};

export function MemesPanel({
  memes,
  contagem,
  onChange,
}: {
  memes: ApiMeme[];
  contagem: { tag: string; total: number }[];
  onChange: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [filesKey, setFilesKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  function toggle(tag: string) {
    set("tags", draft.tags.includes(tag) ? draft.tags.filter((item) => item !== tag) : [...draft.tags, tag]);
  }

  function reset() {
    setDraft(EMPTY);
    setEditingId(null);
    setFile(null);
    setAudioFile(null);
    setFilesKey((key) => key + 1);
  }

  function edit(meme: ApiMeme) {
    setEditingId(meme.id);
    setDraft({
      titulo: meme.titulo,
      url: meme.arquivo_url,
      tipo: meme.tipo_midia,
      tags: meme.tags.filter((tag) => SUGGESTED.includes(tag)),
      custom: meme.tags.filter((tag) => !SUGGESTED.includes(tag)).join(", "),
      audioUrl: meme.audio_url ?? "",
      audioDurationMs: meme.audio_duration_ms ?? null,
      duration: meme.default_duration_ms ?? 3500,
    });
    setFile(null);
    setAudioFile(null);
    setFilesKey((key) => key + 1);
    setMessage(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (!file && !draft.url.trim()) {
      setMessage("Envie um arquivo ou informe a URL do meme.");
      return;
    }
    setSaving(true);
    try {
      const allTags = [...new Set([...draft.tags, ...draft.custom.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean)])];
      const form = new FormData();
      form.set("titulo", draft.titulo);
      form.set("tags", allTags.join(","));
      form.set("tipo_midia", draft.tipo);
      form.set("default_duration_ms", String(draft.duration));
      form.set("arquivo_url", draft.url);
      if (file) form.set("file", file);
      if (audioFile) form.set("audio", audioFile);
      else if (draft.audioUrl) {
        form.set("audio_url", draft.audioUrl);
        if (draft.audioDurationMs) form.set("audio_duration_ms", String(draft.audioDurationMs));
      }
      await api(editingId ? `/api/v1/memes/${editingId}` : "/api/v1/memes", { method: editingId ? "PUT" : "POST", body: form });
      setMessage(editingId ? "Meme atualizado." : "Meme cadastrado.");
      reset();
      await onChange();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao salvar meme.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    await api(`/api/v1/memes/${id}`, { method: "DELETE" });
    if (id === editingId) reset();
    await onChange();
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
      <form
        ref={formRef}
        onSubmit={(event) => void save(event)}
        className={`h-fit space-y-3 rounded-2xl border bg-panel p-4 xl:sticky xl:top-4 ${editingId ? "border-ember" : "border-line"}`}
      >
        <h2 className="font-display text-xl">{editingId ? "Editar meme" : "Novo meme"}</h2>
        <input required placeholder="Título" className={INPUT} value={draft.titulo} onChange={(e) => set("titulo", e.target.value)} />

        <fieldset className="space-y-2">
          <legend className="text-sm text-mist">Imagem, GIF ou vídeo</legend>
          {editingId && !file && draft.url && (
            // eslint-disable-next-line @next/next/no-img-element
            draft.tipo === "VIDEO" ? <video src={draft.url} className="h-28 w-full rounded-lg object-cover" muted /> : <img src={draft.url} alt="" className="h-28 w-full rounded-lg object-cover" />
          )}
          <input placeholder="URL do arquivo" className={INPUT} value={draft.url} onChange={(e) => set("url", e.target.value)} />
          <input key={`file-${filesKey}`} type="file" accept="image/*,video/*,.gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm text-mist" />
          {editingId && <p className="text-xs text-mist">Escolha um arquivo só se quiser trocar a mídia.</p>}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm text-mist">Áudio (opcional)</legend>
          {draft.audioUrl && !audioFile && (
            <div className="flex items-center gap-2">
              <audio src={draft.audioUrl} controls className="h-8 min-w-0 flex-1" />
              <button type="button" className="shrink-0 text-xs text-red-300" onClick={() => setDraft((d) => ({ ...d, audioUrl: "", audioDurationMs: null }))}>
                Remover
              </button>
            </div>
          )}
          <input
            placeholder="URL do áudio"
            className={INPUT}
            value={draft.audioUrl}
            onChange={(e) => setDraft((d) => ({ ...d, audioUrl: e.target.value, audioDurationMs: null }))}
          />
          <input key={`audio-${filesKey}`} type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)} className="text-sm text-mist" />
        </fieldset>

        <label className="block text-sm text-mist">Duração na tela (ms)
          <input type="number" min={200} className={`mt-1 ${INPUT}`} value={draft.duration} onChange={(e) => set("duration", Number(e.target.value))} />
          <span className="mt-1 block text-xs">Um áudio mais longo que isso estica o tempo do meme.</span>
        </label>
        <select className={INPUT} value={draft.tipo} onChange={(e) => set("tipo", e.target.value as ApiMeme["tipo_midia"])}>
          <option value="IMAGE">IMAGE</option>
          <option value="GIF">GIF</option>
          <option value="VIDEO">VIDEO</option>
        </select>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED.map((tag) => (
            <button type="button" key={tag} onClick={() => toggle(tag)} className={`rounded-full px-3 py-1 text-xs ${draft.tags.includes(tag) ? "bg-ember text-ink" : "bg-ink text-stone-200"}`}>
              {tag}
            </button>
          ))}
        </div>
        <input placeholder="tags extras, separadas por vírgula" className={INPUT} value={draft.custom} onChange={(e) => set("custom", e.target.value)} />
        <div className="flex gap-2">
          <button disabled={saving} className="flex-1 rounded-xl bg-ember py-2 text-sm font-semibold text-ink disabled:opacity-60">
            {saving ? "Salvando…" : editingId ? "Salvar alterações" : "Cadastrar"}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="rounded-xl border border-line px-4 py-2 text-sm">
              Cancelar
            </button>
          )}
        </div>
        {message && <p className="text-sm text-mist">{message}</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          {contagem.map((row) => (
            <span key={row.tag} className="rounded-full border border-line px-2 py-1 text-xs text-mist">{row.tag} · {row.total}</span>
          ))}
        </div>
      </form>
      <div className="grid content-start gap-3 sm:grid-cols-2">
        {memes.map((meme) => (
          <article key={meme.id} className={`overflow-hidden rounded-2xl border bg-panel ${meme.id === editingId ? "border-ember" : "border-line"}`}>
            <div className="flex h-40 items-center justify-center bg-ink">
              {meme.tipo_midia === "VIDEO" ? (
                <video src={meme.arquivo_url} className="h-full w-full object-cover" muted />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={meme.arquivo_url} alt={meme.titulo} loading="lazy" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="space-y-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{meme.titulo}</h3>
                <div className="flex shrink-0 gap-3">
                  <button className="text-xs text-ember" onClick={() => edit(meme)}>Editar</button>
                  <button className="text-xs text-red-300" onClick={() => void remove(meme.id)}>Excluir</button>
                </div>
              </div>
              <p className="text-xs uppercase text-mist">
                {meme.tipo_midia} · {(meme.default_duration_ms ?? 3500) / 1000}s{meme.audio_url ? " · com áudio" : ""}
              </p>
              {meme.audio_url && <audio src={meme.audio_url} controls preload="none" className="h-8 w-full" />}
              <div className="flex flex-wrap gap-1">
                {meme.tags.map((tag) => <span key={tag} className="rounded-full bg-ember/15 px-2 py-0.5 text-xs text-ember">{tag}</span>)}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
