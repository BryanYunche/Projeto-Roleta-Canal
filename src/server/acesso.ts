export const COOKIE_ACESSO = "roleta_acesso";

export function tokenDeAcesso() {
  return process.env["ROULETTE_API_TOKEN"]?.trim() ?? "";
}

export function usuarioDeAcesso() {
  return process.env["ROULETTE_USER"]?.trim() ?? "";
}

export function senhaDeAcesso() {
  return process.env["ROULETTE_PASSWORD"]?.trim() ?? "";
}

/** Na VPS o painel pede usuário e senha. Sem eles, cai na chave antiga. */
export function loginExigido() {
  return Boolean(usuarioDeAcesso() && senhaDeAcesso()) || Boolean(tokenDeAcesso());
}

/** Compara a chave sem vazar o tamanho pelo tempo quando os dois textos têm o mesmo tamanho. */
export function segredoIgual(recebido: string, esperado: string) {
  if (!esperado || recebido.length !== esperado.length) return false;
  let diff = 0;
  for (let i = 0; i < esperado.length; i++) diff |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i);
  return diff === 0;
}
