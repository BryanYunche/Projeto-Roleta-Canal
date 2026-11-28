"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { RouletteStage } from "@/components/wheel/RouletteStage";
import { opcoesDaQuery } from "@/lib/roulette/take";
import { api, toFaixa, toMeme, toRoleta, type ApiFaixa, type ApiMeme, type ApiRoleta } from "@/lib/api";

function RenderCanvas() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const seed = Number(search.get("seed") ?? "1");
  const query = search.toString();
  const opcoes = useMemo(() => opcoesDaQuery((chave) => new URLSearchParams(query).get(chave)), [query]);
  const [pack, setPack] = useState<{ roleta: ReturnType<typeof toRoleta>; memes: ReturnType<typeof toMeme>[]; faixas: ReturnType<typeof toFaixa>[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    let ignore = false;
    api<{ roleta: ApiRoleta; memes: ApiMeme[]; faixas: ApiFaixa[]; curva_chance?: number }>(`/api/v1/roulettes/${params.id}`)
      .then((data) => {
        if (!ignore) setPack({ roleta: toRoleta(data.roleta, data.curva_chance), memes: data.memes.map(toMeme), faixas: data.faixas.map(toFaixa) });
      })
      .catch((reason: Error) => {
        if (!ignore) setError(reason.message);
      });
    return () => {
      ignore = true;
    };
  }, [params.id]);

  if (error) return <p style={{ color: "white", padding: 24 }}>{error}</p>;
  if (!pack) return <div style={{ width: 1080, height: 1920, background: "#000" }} />;
  return (
    <RouletteStage
      roleta={pack.roleta}
      memes={pack.memes}
      faixas={pack.faixas}
      seed={Number.isFinite(seed) ? seed : 1}
      opcoes={opcoes}
      mode="record"
      className="block h-[1920px] w-[1080px]"
    />
  );
}

export default function RenderViewPage() {
  return (
    <>
      <style>{`nextjs-portal,[data-nextjs-dev-overlay],[data-next-badge]{display:none !important}`}</style>
      <Suspense fallback={<div style={{ width: 1080, height: 1920, background: "#000" }} />}>
        <RenderCanvas />
      </Suspense>
    </>
  );
}
