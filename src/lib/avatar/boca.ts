/** Formas de boca do Rhubarb Lip Sync (A a H, X = silêncio) e as bocas de um modelo VRM. */
export type FormaBoca = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "X";
export type MarcaBoca = { t: number; forma: FormaBoca };
export type BocaVrm = { aa: number; ih: number; ou: number; ee: number; oh: number };

export const FORMAS_BOCA: readonly FormaBoca[] = ["A", "B", "C", "D", "E", "F", "G", "H", "X"];
const FECHADA: BocaVrm = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
const FORMA_VRM: Record<FormaBoca, Partial<BocaVrm>> = {
  A: {}, // M, B, P
  B: { ih: 0.45 }, // K, S, T
  C: { ee: 0.75 }, // E
  D: { aa: 1 }, // A
  E: { oh: 0.75 }, // Ó
  F: { ou: 0.9 }, // U, O
  G: { ih: 0.3 }, // F, V
  H: { aa: 0.35, ih: 0.15 }, // L
  X: {},
};

function formaEm(marcas: MarcaBoca[], t: number): FormaBoca {
  let forma: FormaBoca = "X";
  for (const marca of marcas) {
    if (marca.t > t) break;
    forma = marca.forma;
  }
  return forma;
}

/** Boca no instante `t` da fala, suavizada numa janela de 100 ms para não pular de uma forma a outra. */
export function bocaNoInstante(marcas: MarcaBoca[] | null | undefined, t: number, duracao: number, volume: number): BocaVrm {
  if (t < 0 || t >= duracao) return { ...FECHADA };
  // Sem marcas (fala sem Rhubarb), a boca abre com o volume da voz.
  if (!marcas?.length) return { ...FECHADA, aa: Math.min(1, volume * 0.9), oh: Math.min(0.3, volume * 0.25) };
  const soma = { ...FECHADA };
  const passos = [-0.05, -0.025, 0, 0.025, 0.05];
  for (const passo of passos) {
    const forma = FORMA_VRM[formaEm(marcas, t + passo)];
    for (const chave of Object.keys(soma) as (keyof BocaVrm)[]) soma[chave] += (forma[chave] ?? 0) / passos.length;
  }
  // Fala mais alta abre mais a boca.
  const forca = 0.65 + 0.35 * Math.min(1, volume);
  for (const chave of Object.keys(soma) as (keyof BocaVrm)[]) soma[chave] *= forca;
  return soma;
}
