"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import { api } from "@/lib/api";

type Video = { nome: string; bytes: number; criado_em: string; download_url: string; reproduzir_url: string };

function tamanho(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function quando(iso: string) {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;
  return data.toLocaleString("pt-BR");
}

export function GaleriaPanel() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setAviso(null);
    try {
      const data = await api<{ videos: Video[] }>("/api/v1/videos");
      setVideos(data.videos);
      setEscolhido((atual) => (atual && data.videos.some((video) => video.nome === atual) ? atual : data.videos[0]?.nome ?? null));
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Falha ao ler a galeria.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void carregar();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [carregar]);

  const aberto = videos.find((video) => video.nome === escolhido) ?? null;

  async function apagar(video: Video) {
    if (!confirm(`Apagar “${video.nome}” da VPS?`)) return;
    setAviso(null);
    try {
      await api(video.download_url, { method: "DELETE" });
      await carregar();
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Falha ao apagar.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-stone-50">Galeria</h2>
          <p className="mt-1 max-w-2xl text-sm text-mist">Os MP4 ficam no servidor. Dá para assistir aqui e baixar o arquivo para a sua máquina.</p>
        </div>
        <button type="button" onClick={() => void carregar()} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-stone-200">
          <RefreshCw size={14} /> Atualizar
        </button>
      </div>
      {aviso && <p className="rounded-xl border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200">{aviso}</p>}
      {carregando ? (
        <p className="text-mist">Lendo os vídeos…</p>
      ) : videos.length === 0 ? (
        <p className="rounded-2xl border border-line bg-panel px-4 py-8 text-sm text-mist">Nenhum vídeo gravado ainda. Em Roletas, use Gerar Vídeo ou Gravar este take.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <ul className="space-y-2">
            {videos.map((video) => (
              <li key={video.nome}>
                <button
                  type="button"
                  onClick={() => setEscolhido(video.nome)}
                  className={`w-full rounded-xl border px-3 py-2 text-left text-sm ${escolhido === video.nome ? "border-ember bg-ember/10" : "border-line bg-panel"}`}
                >
                  <span className="block truncate font-semibold text-stone-100">{video.nome}</span>
                  <span className="mt-1 block text-xs text-mist">{quando(video.criado_em)} · {tamanho(video.bytes)}</span>
                </button>
              </li>
            ))}
          </ul>
          {aberto && (
            <section className="space-y-3 rounded-2xl border border-line bg-panel p-4">
              <video key={aberto.reproduzir_url} src={aberto.reproduzir_url} controls className="mx-auto max-h-[70vh] rounded-xl bg-black" />
              <div className="flex flex-wrap items-center gap-2">
                <a href={aberto.download_url} download={aberto.nome} className="flex items-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink">
                  <Download size={14} /> Baixar MP4
                </a>
                <button type="button" onClick={() => void apagar(aberto)} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-stone-200">
                  <Trash2 size={14} /> Apagar
                </button>
                <span className="text-xs text-mist">{tamanho(aberto.bytes)}</span>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
