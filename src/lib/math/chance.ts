export function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

export function easeOutQuart(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - (1 - x) ** 4;
}

export function easeOutQuartDerivative(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return 4 * (1 - x) ** 3;
}

/** 50 é a curva suave atual. 0 iguala tudo. 100 aperta os comuns. */
export const CURVA_ATUAL = 50;
export const EXPOENTE_ATUAL = 0.45;
/** A maior fatia da sorte não passa de 50%. */
export const CHANCE_MAXIMA = 0.5;
/** A menor fatia da sorte não fica abaixo de 0,01%. */
export const CHANCE_MINIMA = 0.0001;

export function expoenteDaCurva(curva: number) {
  const t = Math.min(100, Math.max(0, Number.isFinite(curva) ? curva : CURVA_ATUAL));
  if (t <= CURVA_ATUAL) return (t / CURVA_ATUAL) * EXPOENTE_ATUAL;
  return EXPOENTE_ATUAL + ((t - CURVA_ATUAL) / (100 - CURVA_ATUAL)) * 1.35;
}

/**
 * Chance cai com o peso. Na curva 50 o expoente é 0,45.
 * Na curva 0 o peso não muda a chance.
 */
export function dropChances(pesos: number[], curva = CURVA_ATUAL): number[] {
  if (pesos.length === 0) return [];
  for (const peso of pesos) {
    if (!(peso > 0) || !Number.isFinite(peso)) {
      throw new Error("Cada peso precisa ser um número maior que zero.");
    }
  }
  const expoente = expoenteDaCurva(curva);
  if (expoente === 0) return pesos.map(() => 1);
  return pesos.map((peso) => peso ** -expoente);
}

/** Segura a maior chance em 50% e a menor em 0,01%, sem furar a soma 100%. */
export function limitarProporcoes(proporcoes: number[]): number[] {
  const n = proporcoes.length;
  if (n === 0) return [];
  if (n === 1) return [1];
  const piso = Math.min(CHANCE_MINIMA, 1 / n);
  const teto = Math.max(CHANCE_MAXIMA, 1 / n);
  const travado = new Array<boolean>(n).fill(false);
  const valor = new Array<number>(n).fill(0);
  let restante = 1;
  let livres = proporcoes.map((peso, indice) => ({ peso, indice }));
  for (let volta = 0; volta < n; volta++) {
    const soma = livres.reduce((total, item) => total + item.peso, 0);
    let pior: { indice: number; excesso: number; acima: boolean } | null = null;
    for (const item of livres) {
      const fatia = soma > 0 ? (item.peso / soma) * restante : restante / livres.length;
      if (fatia > teto + 1e-12) {
        const excesso = fatia - teto;
        if (!pior || excesso > pior.excesso) pior = { indice: item.indice, excesso, acima: true };
      } else if (fatia < piso - 1e-12) {
        const excesso = piso - fatia;
        if (!pior || excesso > pior.excesso) pior = { indice: item.indice, excesso, acima: false };
      }
    }
    if (!pior) {
      for (const item of livres) valor[item.indice] = soma > 0 ? (item.peso / soma) * restante : restante / livres.length;
      break;
    }
    const ajustado = pior.acima ? teto : piso;
    travado[pior.indice] = true;
    valor[pior.indice] = ajustado;
    restante -= ajustado;
    livres = livres.filter((item) => !travado[item.indice]);
    if (livres.length === 0) break;
  }
  const soma = valor.reduce((total, item) => total + item, 0);
  return soma > 0 ? valor.map((item) => item / soma) : valor;
}

export type ChanceSlice = {
  chance: number;
  proporcao: number;
  angulo: number;
};

export function normalizeChances(chances: number[]): ChanceSlice[] {
  if (chances.length === 0) return [];
  const sum = chances.reduce((acc, value) => acc + value, 0);
  if (!(sum > 0)) throw new Error("A soma das chances precisa ser positiva.");
  const slices = chances.map((chance) => {
    const proporcao = chance / sum;
    return { chance, proporcao, angulo: proporcao * 360 };
  });
  const drift = 360 - slices.reduce((acc, slice) => acc + slice.angulo, 0);
  slices[slices.length - 1].angulo += drift;
  return slices;
}
