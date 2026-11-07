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

/**
 * Chance de drop calculada em tempo de execução.
 * O maior peso recebe 0.001 e o menor recebe 0.500.
 * Os demais interpolam linearmente o inverso do peso.
 * Pesos iguais retornam 0.5 para cada item.
 */
export function dropChances(pesos: number[]): number[] {
  if (pesos.length === 0) return [];
  for (const peso of pesos) {
    if (!(peso > 0) || !Number.isFinite(peso)) {
      throw new Error("Cada peso precisa ser um número maior que zero.");
    }
  }
  const pMin = Math.min(...pesos);
  const pMax = Math.max(...pesos);
  if (pMin === pMax) return pesos.map(() => 0.5);
  const invMin = 1 / pMin;
  const invMax = 1 / pMax;
  const denom = invMin - invMax;
  return pesos.map((peso) => {
    const inv = 1 / peso;
    return 0.001 + (0.5 - 0.001) * ((inv - invMax) / denom);
  });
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
