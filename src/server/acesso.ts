export const COOKIE_ACESSO = "roleta_acesso";

export function tokenDeAcesso() {
  return process.env["ROULETTE_API_TOKEN"]?.trim() ?? "";
}

/** Compara a chave sem vazar o tamanho pelo tempo quando os dois textos têm o mesmo tamanho. */
export function segredoIgual(recebido: string, esperado: string) {
  if (!esperado || recebido.length !== esperado.length) return false;
  let diff = 0;
  for (let i = 0; i < esperado.length; i++) diff |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i);
  return diff === 0;
}
