import { amostrar, formatPeso, poderMaximo } from "@/lib/roulette/engine";
import type { CategoriaModel, RoletaModel, Simulation, ThemeId } from "@/lib/roulette/types";
import { corSobreFundo } from "@/lib/color/shade";
import { frameAt, isAnimated, sourceSize, type MemeSource } from "@/lib/media/animated";
import { paintThemeBackdrop, paintThemeFx, paintThemePointer, paintThemeRing, sliceStyle, themeFont } from "@/components/wheel/theme-paint";

export const FRAME_W = 1080;
export const FRAME_H = 1920;

const RANK_COLOR: Record<string, string> = {
  Comum: "#d6d3d1",
  Incomum: "#4ade80",
  Raro: "#38bdf8",
  Épico: "#c084fc",
  Lendário: "#fbbf24",
  Mítico: "#fb7185",
};

export function paintFrame(
  ctx: CanvasRenderingContext2D,
  roleta: RoletaModel,
  sim: Simulation,
  time: number,
  images: Map<string, MemeSource>,
) {
  const sample = amostrar(sim, time);
  const theme = roleta.tema ?? "ANIME";
  ctx.clearRect(0, 0, FRAME_W, FRAME_H);
  paintThemeBackdrop(ctx, theme, time);
  const wash = ctx.createRadialGradient(540, 860, 40, 540, 980, 900);
  wash.addColorStop(0, "rgba(255,255,255,0.05)");
  wash.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, FRAME_W, FRAME_H);

  if (sample.scene === "finale") {
    paintFinale(ctx, roleta, sim);
    return;
  }
  if (sample.scene === "revelacao") {
    paintRevelacao(ctx, roleta, sim, sample.progress, sample.elapsed, images);
    return;
  }

  const categoria = roleta.categorias[sample.index];
  paintTop(ctx, roleta, categoria, sample, theme);
  ctx.save();
  if (theme === "TOON" && sample.landedAgo > 0 && sample.landedAgo < 0.45) {
    const pulse = Math.sin((sample.landedAgo / 0.45) * Math.PI);
    ctx.translate(470, 980);
    ctx.scale(1 + pulse * 0.05, 1 - pulse * 0.04);
    ctx.translate(-470, -980);
  }
  paintWheel(ctx, categoria, sample.rotation, theme, time);
  paintThemeRing(ctx, theme, time, sample.landedAgo);
  paintThemePointer(ctx, theme);
  ctx.restore();
  paintThemeFx(ctx, theme, time, sample.spinSpeed, sample.landedAgo);
  if (sample.meme && sample.memeAlpha > 0) {
    paintMeme(ctx, sample.meme.arquivoUrl, sample.memeScale, sample.memeAlpha, sample.memeElapsed, images);
  }
  paintPower(ctx, sample.power, poderMaximo(roleta.categorias), time);
  paintFooter(ctx, sample.footer);
  paintPips(ctx, roleta.categorias.length, sample.index);
}

function paintTop(
  ctx: CanvasRenderingContext2D,
  roleta: RoletaModel,
  categoria: RoletaModel["categorias"][number],
  sample: Extract<ReturnType<typeof amostrar>, { scene: "wheel" }>,
  theme: ThemeId,
) {
  round(ctx, 70, 64, 940, 280, 36);
  ctx.fillStyle = "rgba(10,8,7,0.78)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = categoria.corDestaque;
  ctx.stroke();

  ctx.fillStyle = categoria.corDestaque;
  ctx.font = "700 28px Inter";
  ctx.textAlign = "left";
  ctx.fillText("ATRIBUTO", 120, 128);
  ctx.font = `700 54px ${themeFont(theme)}`;
  ctx.fillStyle = "#fff8ee";
  ctx.fillText(`${categoria.icone}  ${categoria.titulo}`, 120, 196);

  const label = sample.pointerItem?.nome ?? sample.winnerName;
  const color = corSobreFundo(sample.pointerItem?.corFundo ?? "#fff8ee", "#0a0807");
  const family = sample.pointerItem?.tipoLetra ?? "Montserrat";
  ctx.font = `700 ${fit(ctx, label, family, 820, 64, 28) || 28}px ${family}`;
  ctx.fillStyle = color;
  ctx.fillText(label, 120, 286);
}

function paintWheel(ctx: CanvasRenderingContext2D, categoria: RoletaModel["categorias"][number], rotation: number, theme: ThemeId, time: number) {
  const cx = 470;
  const cy = 980;
  const radius = 360;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 18, 0, Math.PI * 2);
  ctx.fillStyle = "#120e0c";
  ctx.fill();
  ctx.restore();

  let cursor = 0;
  for (const item of categoria.itens) {
    const start = -Math.PI / 2 + ((cursor + rotation) * Math.PI) / 180;
    const end = start + (item.angulo * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = item.corFundo;
    ctx.fill();
    const edge = sliceStyle(theme);
    ctx.strokeStyle = edge.stroke;
    ctx.lineWidth = edge.width;
    if (theme === "Y2K" && sampleWinner(categoria, rotation) === item.id && Math.floor(time * 6) % 2 === 0) {
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 8;
    }
    ctx.stroke();

    const mid = start + (end - start) / 2;
    const arc = (item.angulo * Math.PI) / 180;
    const rotulo = rotuloRadial(ctx, item.nome, item.tipoLetra, arc, 98, radius - 14);
    if (rotulo) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius - 6, start, end);
      ctx.closePath();
      ctx.clip();
      ctx.translate(cx, cy);
      ctx.rotate(mid);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${rotulo.size}px ${item.tipoLetra}`;
      paintLabel(ctx, item.nome, item.corLetra, rotulo.r, 0);
      ctx.restore();
    }
    cursor += item.angulo;
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.fillStyle = "#100e0c";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#e39b45";
  ctx.stroke();
  ctx.fillStyle = "#fff8ee";
  ctx.font = `700 22px ${themeFont(theme)}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FORGE", cx, cy);
}

function rotuloRadial(ctx: CanvasRenderingContext2D, nome: string, familia: string, arc: number, hub: number, rim: number) {
  if (!(arc > 0)) return null;
  const alcance = rim - hub;
  const folga = 0.78;
  for (let size = 46; size >= 8; size -= 1) {
    ctx.font = `700 ${size}px ${familia}`;
    const largura = ctx.measureText(nome).width;
    if (largura > alcance) continue;
    const r = Math.max(hub, size / (arc * folga));
    if (r + largura <= rim) return { size, r };
  }
  const size = Math.max(5, Math.min(46, (rim - 20) * arc * folga));
  ctx.font = `700 ${size}px ${familia}`;
  const largura = ctx.measureText(nome).width;
  return { size, r: Math.max(hub, Math.min(rim - 12, rim - largura)) };
}

function paintLabel(ctx: CanvasRenderingContext2D, text: string, color: string, x: number, y: number) {
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? 32);
  const claro = corSobreFundo(color, "#111111") === color;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(1, size * 0.1);
  ctx.strokeStyle = claro ? "#111111" : "#F8FAFC";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function paintPreview(ctx: CanvasRenderingContext2D, roleta: RoletaModel, categoria: CategoriaModel, rotation: number) {
  const theme = roleta.tema ?? "ANIME";
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  const scale = Math.min(width, height) / 860;
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-470, -980);
  paintThemeBackdrop(ctx, theme, rotation / 30);
  paintWheel(ctx, categoria, rotation, theme, rotation / 30);
  paintThemeRing(ctx, theme, rotation / 30, 0.2);
  paintThemePointer(ctx, theme);
  paintThemeFx(ctx, theme, rotation / 30, 0.4, 0.2);
  ctx.restore();
}

function sampleWinner(categoria: CategoriaModel, rotation: number) {
  let cursor = 0;
  const local = ((-rotation % 360) + 360) % 360;
  for (const item of categoria.itens) {
    if (local >= cursor && local < cursor + item.angulo) return item.id;
    cursor += item.angulo;
  }
  return categoria.itens.at(-1)?.id ?? "";
}

function paintMeme(
  ctx: CanvasRenderingContext2D,
  url: string,
  scale: number,
  alpha: number,
  elapsed: number,
  images: Map<string, MemeSource>,
) {
  const source = images.get(url);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(470, 980);
  ctx.scale(scale, scale);
  // Só a mídia, com cantos arredondados: sem borda e sem o título do meme.
  round(ctx, -250, -250, 500, 500, 36);
  ctx.fillStyle = "#0c0b0a";
  ctx.fill();
  ctx.clip();
  if (source) {
    // Preenche o quadro de 500×500 sem esticar: GIFs raramente são quadrados.
    const { width, height } = sourceSize(source);
    const cover = Math.max(500 / width, 500 / height);
    const w = width * cover;
    const h = height * cover;
    const image = isAnimated(source) ? frameAt(source, elapsed * 1000) : source;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

function paintPower(ctx: CanvasRenderingContext2D, power: number, max: number, time: number) {
  const x = 900;
  const y = 420;
  const w = 92;
  const h = 1200;
  round(ctx, x, y, w, h, 28);
  ctx.fillStyle = "rgba(12,10,9,0.85)";
  ctx.fill();
  ctx.strokeStyle = "#3a3128";
  ctx.stroke();
  const teto = max / 8;
  const razao = teto > 0 ? Math.max(0, power / teto) : 0;
  const pct = Math.min(1, razao);
  const fillH = (h - 16) * pct;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, "#fbbf24");
  grad.addColorStop(0.55, "#f97316");
  grad.addColorStop(1, "#ef4444");
  round(ctx, x + 8, y + h - 8 - fillH, w - 16, fillH, 20);
  ctx.fillStyle = grad;
  ctx.fill();
  if (razao > 1) paintDerrame(ctx, x, y, w, h, time, razao - 1);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#fff8ee";
  ctx.font = "700 22px Inter";
  ctx.textAlign = "center";
  ctx.fillText("PODER", 0, 0);
  ctx.restore();
  ctx.fillStyle = razao > 1 ? "#fb7185" : "#f8f1e4";
  const valor = razao * 1000;
  const leitura = `${valor.toLocaleString("pt-BR", { maximumFractionDigits: valor >= 100 ? 0 : 1, minimumFractionDigits: valor >= 100 ? 0 : 1 })}%`;
  ctx.font = `700 ${fit(ctx, leitura, "Inter", 160, 28, 14) || 14}px Inter`;
  ctx.textAlign = "center";
  ctx.fillText(leitura, x + w / 2, y + h + 46);
}

/** A ponta direita da barra racha e o excesso escorre na borda, fora da roleta. */
function paintDerrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, excesso: number) {
  const forca = Math.max(0.35, Math.min(1, excesso / 1.5));
  const ponta = x + w - 6;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ponta - 8, y - 8, FRAME_W - ponta + 8, h + 40);
  ctx.clip();
  ctx.translate(0, Math.sin(time * 22) * 1.5);
  ctx.strokeStyle = `rgba(255, 248, 238, ${0.85 * forca})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ponta - 4, y + 10);
  ctx.lineTo(ponta + 10, y + 22);
  ctx.lineTo(ponta + 2, y + 34);
  ctx.lineTo(ponta + 16, y + 48);
  ctx.stroke();
  const gotas = 5 + Math.round(forca * 4);
  for (let i = 0; i < gotas; i++) {
    const ciclo = 0.9 + (i % 4) * 0.18;
    const t = ((time * (0.7 + forca * 0.4) + i * 0.23) % ciclo) / ciclo;
    const gx = ponta + 10 + (i % 3) * 18;
    const gy = y + 28 + t * Math.min(520, h * 0.42);
    const raio = (9 - t * 5) * forca;
    ctx.beginPath();
    ctx.arc(gx, gy, Math.max(2, raio), 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? `rgba(251, 146, 60, ${0.9 - t * 0.45})` : `rgba(251, 191, 36, ${0.85 - t * 0.4})`;
    ctx.fill();
  }
  ctx.restore();
}

function paintFooter(ctx: CanvasRenderingContext2D, footer: string | null) {
  round(ctx, 48, 1688, 984, 176, 32);
  ctx.fillStyle = "rgba(10,8,7,0.88)";
  ctx.fill();
  ctx.strokeStyle = "#3a3128";
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#e39b45";
  ctx.font = "700 22px Inter";
  ctx.fillText("ÚLTIMO ATRIBUTO SORTEADO", 84, 1752);
  ctx.fillStyle = "#fff8ee";
  ctx.font = `700 ${fit(ctx, footer ?? "Aguardando o primeiro sorteio", "Inter", 900, 34, 22) || 22}px Inter`;
  ctx.fillText(footer ?? "Aguardando o primeiro sorteio", 84, 1808);
}

function paintPips(ctx: CanvasRenderingContext2D, total: number, active: number) {
  const gap = 28;
  const width = total * gap;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(540 - width / 2 + i * gap, 390, i === active ? 8 : 5, 0, Math.PI * 2);
    ctx.fillStyle = i === active ? "#e39b45" : i < active ? "#fff8ee" : "#4a4138";
    ctx.fill();
  }
}

function paintFinale(ctx: CanvasRenderingContext2D, roleta: RoletaModel, sim: Simulation) {
  round(ctx, 70, 120, 940, 1680, 42);
  ctx.fillStyle = "rgba(12,10,9,0.92)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#e39b45";
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#e39b45";
  ctx.font = "700 24px Inter";
  ctx.fillText(roleta.nomeProjeto.toUpperCase(), 540, 200);
  ctx.fillStyle = "#fff8ee";
  ctx.font = "700 64px Cinzel";
  ctx.fillText("Ficha", 540, 280);
  ctx.font = "700 28px Inter";
  ctx.fillStyle = "#a3988c";
  ctx.fillText("Personagem forjado", 540, 328);

  const rowH = Math.min(132, Math.floor(980 / Math.max(sim.hits.length, 1)));
  sim.hits.forEach((hit, index) => {
    const y = 400 + index * (rowH + 16);
    round(ctx, 120, y, 840, rowH, 24);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = hit.categoria.corDestaque;
    ctx.font = "700 22px Inter";
    ctx.fillText(`${hit.categoria.icone}  ${hit.categoria.titulo}`, 150, y + rowH * 0.38);
    ctx.font = `700 ${Math.min(40, rowH * 0.32)}px ${hit.item.tipoLetra}`;
    ctx.fillStyle = corSobreFundo(hit.item.corFundo, "#0c0a09");
    ctx.fillText(hit.item.nome, 150, y + rowH * 0.78);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff8ee";
    ctx.font = "700 28px Inter";
    ctx.fillText(`+${formatPeso(hit.item.peso)}`, 920, y + rowH * 0.62);
  });

  const rankColor = RANK_COLOR[sim.rank] ?? "#fff";
  ctx.textAlign = "center";
  ctx.fillStyle = rankColor;
  ctx.font = "700 26px Inter";
  ctx.fillText(`RANK ${sim.rank.toUpperCase()}`, 540, 1540);
  ctx.font = "700 72px Cinzel";
  ctx.fillStyle = "#fff8ee";
  ctx.fillText(formatPeso(sim.poderTotal), 540, 1630);
  ctx.font = "700 24px Inter";
  ctx.fillStyle = "#e39b45";
  ctx.fillText("PODER TOTAL", 540, 1680);
}

/** Cena final: a imagem do take (ex.: gerada por IA) em destaque, com zoom lento e flash na entrada. */
function paintRevelacao(
  ctx: CanvasRenderingContext2D,
  roleta: RoletaModel,
  sim: Simulation,
  progress: number,
  elapsed: number,
  images: Map<string, MemeSource>,
) {
  if (!sim.revelacao) return;
  const theme = roleta.tema ?? "ANIME";
  const source = images.get(sim.revelacao.url);
  const entrada = Math.min(1, elapsed / 0.6);
  const ease = 1 - (1 - entrada) ** 3;

  const titulo = sim.revelacao.titulo.trim();
  if (titulo) {
    ctx.save();
    ctx.globalAlpha = ease;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff8ee";
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 18;
    const family = themeFont(theme);
    fit(ctx, titulo.toUpperCase(), family, 920, 76, 34);
    ctx.fillText(titulo.toUpperCase(), 540, 250 - (1 - ease) * 40);
    ctx.restore();
  }

  const box = { x: 70, y: 330, w: 940, h: 1260 };
  ctx.save();
  ctx.globalAlpha = ease;
  const pop = 0.82 + 0.18 * ease;
  ctx.translate(540, box.y + box.h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-540, -(box.y + box.h / 2));
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 50;
  round(ctx, box.x, box.y, box.w, box.h, 44);
  ctx.fillStyle = "#0c0b0a";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  if (source) {
    const { width, height } = sourceSize(source);
    const zoom = 1 + 0.08 * progress;
    const cover = Math.max(box.w / width, box.h / height) * zoom;
    const w = width * cover;
    const h = height * cover;
    const image = isAnimated(source) ? frameAt(source, elapsed * 1000) : source;
    ctx.drawImage(image, 540 - w / 2, box.y + box.h / 2 - h / 2, w, h);
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = ease;
  round(ctx, box.x, box.y, box.w, box.h, 44);
  ctx.lineWidth = 6;
  ctx.strokeStyle = RANK_COLOR[sim.rank] ?? "#e39b45";
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = ease;
  ctx.textAlign = "center";
  ctx.fillStyle = RANK_COLOR[sim.rank] ?? "#fff";
  ctx.font = "700 34px Inter";
  ctx.fillText(`RANK ${sim.rank.toUpperCase()} · PODER ${formatPeso(sim.poderTotal)}`, 540, 1680);
  ctx.fillStyle = "#a3988c";
  ctx.font = "700 26px Inter";
  ctx.fillText(roleta.nomeProjeto.toUpperCase(), 540, 1735);
  ctx.restore();

  if (elapsed < 0.35) {
    ctx.save();
    ctx.globalAlpha = 1 - elapsed / 0.35;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, FRAME_W, FRAME_H);
    ctx.restore();
  }
}

function fit(ctx: CanvasRenderingContext2D, text: string, family: string, maxWidth: number, max: number, min: number) {
  let size = max;
  while (size >= min) {
    ctx.font = `700 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 1;
  }
  return 0;
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function mix(hex: string, target: string, amount: number) {
  const a = rgb(hex) ?? [0, 0, 0];
  const b = rgb(target) ?? [255, 255, 255];
  const c = a.map((channel, index) => Math.round(channel + (b[index] - channel) * amount));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function rgb(hex: string) {
  const value = hex.trim().replace("#", "");
  const full = value.length === 3 ? value.split("").map((ch) => ch + ch).join("") : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}
