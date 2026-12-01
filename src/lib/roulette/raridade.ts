/** Raridade pelo peso, do mais comum ao mais raro. O narrador usa para dosar a reação. */
export function raridadePorPeso(peso: number) {
  if (peso <= 20) return "comum";
  if (peso <= 75) return "incomum";
  if (peso <= 220) return "lendária";
  if (peso <= 450) return "mítica";
  if (peso <= 800) return "raríssima";
  return "a mais rara de todas";
}
