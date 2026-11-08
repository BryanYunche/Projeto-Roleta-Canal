/** Cabe no arco da roleta sem atravessar a borda, mesmo nas fontes mais largas. */
export const LIMITE_ROTULO = 16;

const PRETO = "#111111";
const BRANCO = "#F8FAFC";

export function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.trim().replace("#", "");
  const full = raw.length === 3 ? [...raw].map((ch) => ch + ch).join("") : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [180, 122, 48];
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function rgbToHex(r: number, g: number, b: number) {
  const canal = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${canal(r)}${canal(g)}${canal(b)}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return { h: h / 6, s, l };
}

function hueToRgb(p: number, q: number, t: number) {
  let x = t;
  if (x < 0) x += 1;
  if (x > 1) x -= 1;
  if (x < 1 / 6) return p + (q - p) * 6 * x;
  if (x < 1 / 2) return q;
  if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
  return p;
}

export function hslToHex(h: number, s: number, l: number) {
  const sat = Math.max(0, Math.min(1, s));
  const lig = Math.max(0, Math.min(1, l));
  if (sat === 0) {
    const cinza = lig * 255;
    return rgbToHex(cinza, cinza, cinza);
  }
  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;
  return rgbToHex(hueToRgb(p, q, h + 1 / 3) * 255, hueToRgb(p, q, h) * 255, hueToRgb(p, q, h - 1 / 3) * 255);
}

function canalLinear(c: number) {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

export function luminancia(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * canalLinear(r) + 0.7152 * canalLinear(g) + 0.0722 * canalLinear(b);
}

export function contraste(fundo: string, letra: string) {
  const a = luminancia(fundo);
  const b = luminancia(letra);
  const claro = Math.max(a, b);
  const escuro = Math.min(a, b);
  return (claro + 0.05) / (escuro + 0.05);
}

export function corDaLetra(fundo: string) {
  return contraste(fundo, PRETO) >= contraste(fundo, BRANCO) ? PRETO : BRANCO;
}

/** Letra que continua legível quando o fundo da tela não é a fatia. */
export function corSobreFundo(preferida: string, fundo: string) {
  if (contraste(fundo, preferida) >= 4.5) return preferida;
  return contraste(fundo, BRANCO) >= contraste(fundo, PRETO) ? BRANCO : PRETO;
}

/** Sólidas e distantes entre si. Cada uma cabe no máximo duas vezes num atributo. */
const FUNDOS_SOLIDOS = [
  "#DC2626",
  "#F59E0B",
  "#16A34A",
  "#0891B2",
  "#2563EB",
  "#7C3AED",
  "#BE185D",
  "#44403C",
  "#EA580C",
  "#65A30D",
  "#0F766E",
  "#4F46E5",
  "#BE123C",
  "#A16207",
  "#0369A1",
  "#6D28D9",
  "#9F1239",
  "#3F6212",
  "#B45309",
  "#1E293B",
];

export function coresSolidas(quantidade: number) {
  if (quantidade < 1) return [];
  const distintas = Math.ceil(quantidade / 2);
  if (distintas > FUNDOS_SOLIDOS.length) {
    throw new Error(`Um atributo com ${quantidade} valores precisaria repetir uma cor mais de duas vezes.`);
  }
  const paleta = FUNDOS_SOLIDOS.slice(0, distintas).map((fundo) => ({ corFundo: fundo, corLetra: corDaLetra(fundo) }));
  const cores = Array.from({ length: quantidade }, (_, index) => paleta[index % paleta.length]);
  if (quantidade > 2 && cores[0].corFundo === cores[quantidade - 1].corFundo) {
    const troca = cores.findIndex((cor, index) => index > 0 && index < quantidade - 1 && cor.corFundo !== cores[0].corFundo);
    if (troca > 0) {
      const ultima = cores[quantidade - 1];
      cores[quantidade - 1] = cores[troca];
      cores[troca] = ultima;
    }
  }
  return cores;
}
