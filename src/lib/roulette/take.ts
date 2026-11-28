import type { OpcoesTake } from "@/lib/roulette/types";

/** `{a: "x", b: "y"}` -> `a:x,b:y` (ids do Prisma não têm `:` nem `,`). */
export function codificarPares(mapa: Record<string, string> | undefined) {
  if (!mapa) return "";
  return Object.entries(mapa)
    .filter(([chave, valor]) => chave && valor)
    .map(([chave, valor]) => `${encodeURIComponent(chave)}:${encodeURIComponent(valor)}`)
    .join(",");
}

export function decodificarPares(texto: string | null | undefined) {
  const mapa: Record<string, string> = {};
  for (const par of (texto ?? "").split(",")) {
    const [chave, valor] = par.split(":");
    if (chave && valor) mapa[decodeURIComponent(chave)] = decodeURIComponent(valor);
  }
  return mapa;
}

/** Query do render-view para um take: `seed`, `forcar`, `memes`, `final`. */
export function queryDoTake(seed: number, opcoes: OpcoesTake) {
  const params = new URLSearchParams({ seed: String(seed) });
  const forcar = codificarPares(opcoes.forcados);
  const memes = codificarPares(opcoes.memesForcados);
  if (forcar) params.set("forcar", forcar);
  if (memes) params.set("memes", memes);
  if (opcoes.imagemFinalUrl) params.set("final", opcoes.imagemFinalUrl);
  return params.toString();
}

export function opcoesDaQuery(get: (chave: string) => string | null | undefined): OpcoesTake {
  return {
    forcados: decodificarPares(get("forcar")),
    memesForcados: decodificarPares(get("memes")),
    imagemFinalUrl: get("final") || null,
  };
}
