import { existsSync } from "node:fs";
import path from "node:path";
import { fail, options } from "@/server/http";
import { getNarrador, getTake, salvarNarracao, takeJson } from "@/server/narradores";
import { falar, urlDaFala } from "@/server/narrador/voz";
import type { FalaNarracao, NarradorModel } from "@/lib/roulette/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

type Ctx = { params: Promise<{ id: string }> };

/** Só vale o áudio feito com a voz e a emoção atuais, e com a boca do avatar já calculada. */
function temAudio(fala: FalaNarracao, narrador: NarradorModel) {
  return Boolean(fala.audioUrl && fala.duracaoMs && fala.boca && fala.audioUrl === urlDaFala(fala.texto, fala.emocao, narrador) && existsSync(path.join(process.cwd(), "public", fala.audioUrl.replace(/^\//, ""))));
}

/** Gera a voz das falas sem áudio ou feitas com outra voz. Responde em NDJSON com o progresso. */
export async function POST(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const take = await getTake(id);
  if (!take?.narracao) return fail("Gere o roteiro antes das vozes.", 400);
  const narrador = await getNarrador(take.narracao.narradorId);
  if (!narrador) return fail("Narrador do roteiro não encontrado.", 404);
  const narracao = take.narracao;

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      const falas = [...narracao.falas];
      const pendentes = falas.map((fala, index) => ({ fala, index })).filter(({ fala }) => fala.texto.trim() && !temAudio(fala, narrador));
      send({ progress: 0, label: pendentes.length ? `0 de ${pendentes.length} falas` : "Todas as falas já têm voz" });
      try {
        for (let n = 0; n < pendentes.length; n++) {
          const { fala, index } = pendentes[n];
          const inicio = Date.now();
          falas[index] = { ...fala, ...(await falar(fala.texto, fala.emocao, narrador)) };
          // Salva a cada fala: se algo falhar no meio, o que já foi gerado não se perde.
          await salvarNarracao(id, { ...narracao, falas });
          send({ progress: (n + 1) / pendentes.length, label: `${n + 1} de ${pendentes.length} falas`, segundos: (Date.now() - inicio) / 1000 });
        }
        const final = await getTake(id);
        send({ progress: 1, label: "Vozes prontas", take: final ? takeJson(final) : null });
      } catch (error) {
        send({ error: error instanceof Error ? error.message : "Falha ao gerar a voz." });
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" } });
}
