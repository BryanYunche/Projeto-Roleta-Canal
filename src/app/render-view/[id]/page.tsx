"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { RouletteStage } from "@/components/wheel/RouletteStage";
import { opcoesDaQuery } from "@/lib/roulette/take";
import { api, opcoesDoTakeApi, toFaixa, toRoleta, type ApiFaixa, type ApiRoleta, type ApiTake } from "@/lib/api";
import type { OpcoesTake } from "@/lib/roulette/types";

function RenderCanvas() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const seed = Number(search.get("seed") ?? "1");
  const query = search.toString();
  const takeId = search.get("take");
  const opcoesQuery = useMemo(() => opcoesDaQuery((chave) => new URLSearchParams(query).get(chave)), [query]);
  // Take salvo: seed, escolhas e narração vêm do banco (a narração não cabe na URL).
  const [take, setTake] = useState<{ seed: number; opcoes: OpcoesTake } | null>(null);
  const opcoes = take?.opcoes ?? opcoesQuery;
  const seedFinal = take?.seed ?? seed;
  const [pack, setPack] = useState<{ roleta: ReturnType<typeof toRoleta>; faixas: ReturnType<typeof toFaixa>[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!takeId) return;
    let ignore = false;
    api<{ take: ApiTake }>(`/api/v1/takes/${takeId}`)
      .then((data) => {
        if (!ignore) setTake({ seed: data.take.seed, opcoes: opcoesDoTakeApi(data.take) });
      })
      .catch((reason: Error) => {
        if (!ignore) setError(reason.message);
      });
    return () => {
      ignore = true;
    };
  }, [takeId]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    let ignore = false;
    api<{ roleta: ApiRoleta; faixas: ApiFaixa[]; curva_chance?: number }>(`/api/v1/roulettes/${params.id}`)
      .then((data) => {
        if (!ignore) setPack({ roleta: toRoleta(data.roleta, data.curva_chance), faixas: data.faixas.map(toFaixa) });
      })
      .catch((reason: Error) => {
        if (!ignore) setError(reason.message);
      });
    return () => {
      ignore = true;
    };
  }, [params.id]);

  if (error) return <p style={{ color: "white", padding: 24 }}>{error}</p>;
  if (!pack || (takeId && !take)) return <div style={{ width: 1080, height: 1920, background: "#000" }} />;
  return (
    <RouletteStage
      roleta={pack.roleta}
      faixas={pack.faixas}
      seed={Number.isFinite(seedFinal) ? seedFinal : 1}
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
