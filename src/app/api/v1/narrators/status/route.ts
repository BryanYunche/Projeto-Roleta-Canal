import { lerInterruptores } from "@/server/ajustes";
import { lerChaveArquivo } from "@/server/envArquivo";
import { json, options } from "@/server/http";
import { VOZ_URL, vozDisponivel, vozEmocaoDisponivel } from "@/server/narrador/voz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function OPTIONS() { return options(); }

/** Diz se o servidor de voz está no ar e se há credencial para o Claude escrever roteiros. */
export async function GET() {
  const [voz, emocao, claude, gemini, interruptores] = await Promise.all([
    vozDisponivel(),
    vozEmocaoDisponivel(),
    lerChaveArquivo("ANTHROPIC_API_KEY"),
    lerChaveArquivo("GEMINI_API_KEY"),
    lerInterruptores(),
  ]);
  const claudeOk = Boolean(claude || process.env["ANTHROPIC_AUTH_TOKEN"] || process.env["ANTHROPIC_PROFILE"]);
  return json({ voz, voz_url: VOZ_URL, claude: claudeOk, voz_emocao: emocao, gemini: gemini.length > 0, voz_nuvem: interruptores.vozNuvem });
}
