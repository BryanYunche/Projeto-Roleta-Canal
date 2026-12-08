import { fail, json, options, readJson } from "@/server/http";
import { CHAVES_SERVICO, gravarChave, painelServicos, salvarInterruptor, type ChaveServico } from "@/server/servicos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

export async function GET() {
  return json(await painelServicos());
}

export async function PUT(request: Request) {
  const body = await readJson(request).catch(() => null);
  if (!body || typeof body !== "object") return fail("Informe o que mudar.");
  const dados = body as Record<string, unknown>;
  try {
    if ("roteiro_ia" in dados) {
      if (typeof dados.roteiro_ia !== "boolean") return fail("roteiro_ia é verdadeiro ou falso.");
      await salvarInterruptor("roteiroIa", dados.roteiro_ia);
    }
    if ("voz_nuvem" in dados) {
      if (typeof dados.voz_nuvem !== "boolean") return fail("voz_nuvem é verdadeiro ou falso.");
      await salvarInterruptor("vozNuvem", dados.voz_nuvem);
    }
    for (const nome of CHAVES_SERVICO) {
      const campo = nome.toLowerCase();
      if (!(campo in dados)) continue;
      if (typeof dados[campo] !== "string") return fail(`${campo} é um texto.`);
      await gravarChave(nome as ChaveServico, dados[campo] as string);
    }
    return json(await painelServicos());
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Falha ao salvar os serviços.");
  }
}
