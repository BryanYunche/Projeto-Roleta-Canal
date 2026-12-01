import { json, options } from "@/server/http";
import { VOZ_URL, vozDisponivel, vozEmocaoDisponivel } from "@/server/narrador/voz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

/** Diz se o servidor de voz está no ar e se há credencial para o Claude escrever roteiros. */
export async function GET() {
  const [voz, emocao] = await Promise.all([vozDisponivel(), vozEmocaoDisponivel()]);
  const claude = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE);
  return json({ voz, voz_url: VOZ_URL, claude, voz_emocao: emocao, gemini: Boolean(process.env.GEMINI_API_KEY) });
}
