"use client";

import { useState, type FormEvent } from "react";
import { api, type ApiMeme } from "@/lib/api";

const SUGGESTED = ["comum", "incomum", "lendario", "mitico", "aura", "ego", "engraçado", "triste", "surpreso", "ansioso", "sortudo", "azarado"];

export function MemesPanel({
  memes,
  contagem,
  onChange,
}: {
  memes: ApiMeme[];
  contagem: { tag: string; total: number }[];
  onChange: () => Promise<void>;
}) {
  const [titulo, setTitulo] = useState("");
  const [url, setUrl] = useState("");
  const [tipo, setTipo] = useState<ApiMeme["tipo_midia"]>("IMAGE");
  const [tags, setTags] = useState<string[]>(["engraçado"]);
  const [custom, setCustom] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(3500);
  const [message, setMessage] = useState<string | null>(null);

  function toggle(tag: string) {
    setTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    try {
      const allTags = [...tags, ...custom.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean)];
      if (file) {
        const form = new FormData();
        form.set("titulo", titulo);
        form.set("tags", allTags.join(","));
        form.set("tipo_midia", tipo);
        form.set("default_duration_ms", String(duration));
        if (audioFile) form.set("audio", audioFile);
        else if (audioUrl) form.set("audio_url", audioUrl);
        form.set("file", file);
        await api("/api/v1/memes", { method: "POST", body: form });
      } else {
        await api("/api/v1/memes", {
          method: "POST",
          body: JSON.stringify({
            titulo,
            arquivo_url: url,
            tipo_midia: tipo,
            tags: allTags,
            audio_url: audioUrl || null,
            default_duration_ms: duration,
          }),
        });
      }
      setTitulo("");
      setUrl("");
      setFile(null);
      setMessage("Meme cadastrado.");
      await onChange();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao salvar meme.");
    }
  }

  async function remove(id: string) {
    await api(`/api/v1/memes/${id}`, { method: "DELETE" });
    await onChange();
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
      <form onSubmit={(event) => void save(event)} className="space-y-3 rounded-2xl border border-line bg-panel p-4">
        <h2 className="font-display text-xl">Novo meme</h2>
        <input required placeholder="Título" className="w-full rounded-lg border border-line bg-ink px-3 py-2" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <input placeholder="URL do arquivo" className="w-full rounded-lg border border-line bg-ink px-3 py-2" value={url} onChange={(e) => setUrl(e.target.value)} />
        <input type="file" accept="image/*,video/*,.gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm text-mist" />
        <input placeholder="URL do áudio (opcional)" className="w-full rounded-lg border border-line bg-ink px-3 py-2" value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} />
        <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)} className="text-sm text-mist" />
        <label className="text-sm text-mist">Duração sem áudio (ms)
          <input type="number" min={200} className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
        </label>
        <select className="w-full rounded-lg border border-line bg-ink px-3 py-2" value={tipo} onChange={(e) => setTipo(e.target.value as ApiMeme["tipo_midia"])}>
          <option value="IMAGE">IMAGE</option>
          <option value="GIF">GIF</option>
          <option value="VIDEO">VIDEO</option>
        </select>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED.map((tag) => (
            <button type="button" key={tag} onClick={() => toggle(tag)} className={`rounded-full px-3 py-1 text-xs ${tags.includes(tag) ? "bg-ember text-ink" : "bg-ink text-stone-200"}`}>
              {tag}
            </button>
          ))}
        </div>
        <input placeholder="tags extras, separadas por vírgula" className="w-full rounded-lg border border-line bg-ink px-3 py-2" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button className="w-full rounded-xl bg-ember py-2 text-sm font-semibold text-ink">Cadastrar</button>
        {message && <p className="text-sm text-mist">{message}</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          {contagem.map((row) => (
            <span key={row.tag} className="rounded-full border border-line px-2 py-1 text-xs text-mist">{row.tag} · {row.total}</span>
          ))}
        </div>
      </form>
      <div className="grid gap-3 sm:grid-cols-2">
        {memes.map((meme) => (
          <article key={meme.id} className="overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="flex h-40 items-center justify-center bg-ink">
              {meme.tipo_midia === "VIDEO" ? (
                <video src={meme.arquivo_url} className="h-full w-full object-cover" muted />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={meme.arquivo_url} alt={meme.titulo} className="h-full w-full object-cover" />
              )}
            </div>
            <div className="space-y-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{meme.titulo}</h3>
                <button className="text-xs text-red-300" onClick={() => void remove(meme.id)}>Excluir</button>
              </div>
              <p className="text-xs uppercase text-mist">{meme.tipo_midia}{meme.audio_url ? " · com áudio" : ` · ${(meme.default_duration_ms ?? 3500) / 1000}s`}</p>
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
