"use client";

import { useEffect, useRef, useState } from "react";
import { AVATAR_H, AVATAR_W, carregarAvatar3d, type Avatar3d } from "@/components/wheel/avatar3d";
import { poseDoAvatar } from "@/lib/avatar/pose";
import { EMOCOES, type Emocao } from "@/lib/roulette/types";

/** Avatar 3D ao vivo no estúdio: clique numa emoção para ver a expressão e o gesto, falando ou parado. */
export function AvatarPrevia({ url }: { url: string }) {
  const palco = useRef<HTMLDivElement>(null);
  const humor = useRef<{ atual: Emocao; anterior: Emocao; desde: number }>({ atual: "neutro", anterior: "neutro", desde: -10 });
  const falando = useRef(true);
  const [ativo, setAtivo] = useState<Emocao>("neutro");
  const [fala, setFala] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let cancelado = false;
    let quadro = 0;
    let avatar: Avatar3d | null = null;
    const alvo = palco.current;
    setErro(null);
    setCarregando(true);
    carregarAvatar3d(url)
      .then((carregado) => {
        if (cancelado) {
          carregado.liberar();
          return;
        }
        avatar = carregado;
        setCarregando(false);
        const loop = (agora: number) => {
          if (cancelado || !avatar) return;
          quadro = requestAnimationFrame(loop);
          // Aba escondida: não gasta processamento.
          if (alvo && alvo.offsetParent === null) return;
          const tempo = agora / 1000;
          const { atual, anterior, desde } = humor.current;
          const ritmo = Math.abs(Math.sin(tempo * 7.3)) * Math.abs(Math.sin(tempo * 1.9));
          const canvas = avatar.desenhar(
            poseDoAvatar({ tempo, humor: atual, anterior, ha: tempo - desde, fala: falando.current ? { elapsed: tempo, duracao: Infinity, volume: ritmo } : null }),
            tempo,
          );
          if (alvo && canvas.parentElement !== alvo) {
            canvas.style.width = "100%";
            alvo.replaceChildren(canvas);
          }
        };
        quadro = requestAnimationFrame(loop);
      })
      .catch((error: unknown) => {
        if (!cancelado) setErro(error instanceof Error ? error.message : "Não deu para carregar o modelo.");
      });
    return () => {
      cancelado = true;
      cancelAnimationFrame(quadro);
      avatar?.liberar();
      alvo?.replaceChildren();
    };
  }, [url]);

  function escolher(emocao: Emocao) {
    humor.current = { atual: emocao, anterior: humor.current.atual, desde: performance.now() / 1000 };
    setAtivo(emocao);
  }

  return (
    <div className="flex flex-wrap gap-4">
      <div className="relative w-[215px] overflow-hidden rounded-xl bg-ink" style={{ aspectRatio: `${AVATAR_W}/${AVATAR_H}` }}>
        <div ref={palco} />
        {(carregando || erro) && <p className="absolute inset-0 grid place-items-center p-3 text-center text-xs text-mist">{erro ?? "Carregando o modelo…"}</p>}
      </div>
      <div className="flex max-w-xs flex-wrap content-start gap-2">
        {EMOCOES.map((emocao) => (
          <button key={emocao} type="button" onClick={() => escolher(emocao)} className={`rounded-full border px-3 py-1 text-xs ${ativo === emocao ? "border-ember bg-ember text-ink" : "border-line"}`}>
            {emocao}
          </button>
        ))}
        <label className="flex w-full items-center gap-2 text-xs text-mist">
          <input type="checkbox" checked={fala} onChange={(e) => { setFala(e.target.checked); falando.current = e.target.checked; }} /> falando
        </label>
      </div>
    </div>
  );
}
