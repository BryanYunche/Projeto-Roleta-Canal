import type { ThemeId } from "@/lib/roulette/types";

export const THEMES: { id: ThemeId; nome: string; resumo: string; fonte: string }[] = [
  { id: "RPG", nome: "RPG", resumo: "Círculo rúnico de pedra e ferro", fonte: "Cinzel" },
  { id: "ANIME", nome: "Anime", resumo: "Prisma astral radiante", fonte: "Rajdhani" },
  { id: "MITOLOGIA", nome: "Mitologia", resumo: "Roda de mármore e louro", fonte: "Cinzel Decorative" },
  { id: "TOON", nome: "Desenho", resumo: "Arcade saturado com bounce", fonte: "Bangers" },
  { id: "Y2K", nome: "Anos 2000", resumo: "Acrílico cromado e pixel", fonte: "VT323" },
];

export function themeFont(theme: ThemeId) {
  return THEMES.find((entry) => entry.id === theme)?.fonte ?? "Cinzel";
}

const WHEEL = { cx: 470, cy: 980, radius: 360 };

export function paintThemeBackdrop(ctx: CanvasRenderingContext2D, theme: ThemeId, time: number) {
  const { cx, cy } = WHEEL;
  if (theme === "RPG") {
    const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 900);
    g.addColorStop(0, "#2a1418");
    g.addColorStop(1, "#07060b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.strokeStyle = "rgba(212,175,55,0.18)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 430 + i * 18, time * 0.2 + i, time * 0.2 + i + 0.6);
      ctx.stroke();
    }
    return;
  }
  if (theme === "ANIME") {
    const g = ctx.createLinearGradient(0, 0, 1080, 1920);
    g.addColorStop(0, "#1a0b2e");
    g.addColorStop(0.5, "#0b1c3d");
    g.addColorStop(1, "#2a0a22");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 28; i++) {
      const x = (i * 97 + time * 40) % 1080;
      const y = (i * 131) % 1920;
      ctx.fillStyle = i % 2 ? "rgba(244,114,182,0.7)" : "rgba(250,204,21,0.7)";
      ctx.fillRect(x, y, 3, 3);
    }
    return;
  }
  if (theme === "MITOLOGIA") {
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 980);
    g.addColorStop(0, "#f6f1e7");
    g.addColorStop(0.55, "#d9c7a2");
    g.addColorStop(1, "#8c5a3c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    return;
  }
  if (theme === "TOON") {
    ctx.fillStyle = "#fff4cc";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.arc(180, 240, 70, 0, Math.PI * 2);
    ctx.arc(860, 1500, 90, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, 1920);
  g.addColorStop(0, "#dbeafe");
  g.addColorStop(0.4, "#c4b5fd");
  g.addColorStop(1, "#f9a8d4");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(540, 700, 360, 80, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

export function sliceStyle(theme: ThemeId) {
  if (theme === "TOON") return { stroke: "#111111", width: 8 };
  if (theme === "Y2K") return { stroke: "rgba(255,255,255,0.85)", width: 4 };
  if (theme === "MITOLOGIA") return { stroke: "rgba(120,78,46,0.55)", width: 3 };
  if (theme === "ANIME") return { stroke: "rgba(255,255,255,0.35)", width: 2 };
  return { stroke: "rgba(0,0,0,0.55)", width: 3 };
}

export function paintThemeRing(
  ctx: CanvasRenderingContext2D,
  theme: ThemeId,
  time: number,
  landedAgo: number,
) {
  const { cx, cy, radius } = WHEEL;
  ctx.save();
  if (theme === "TOON") {
    const pulse = landedAgo > 0 && landedAgo < 0.45 ? 1 + Math.sin((landedAgo / 0.45) * Math.PI) * 0.045 : 1;
    ctx.translate(cx, cy);
    ctx.scale(pulse, 2 - pulse);
    ctx.translate(-cx, -cy);
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 18, 0, Math.PI * 2);
  if (theme === "RPG") {
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2, true);
    ctx.fillStyle = "#3f342c";
    ctx.fill("evenodd");
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#d6b25e";
    ctx.stroke();
    ctx.fillStyle = "#e7d7a1";
    ctx.font = "700 22px Cinzel";
    ctx.textAlign = "center";
    const runes = "ᚠᚢᚦᚨᚱᚲᚷᚹ";
    for (let i = 0; i < runes.length; i++) {
      const angle = -Math.PI / 2 + (i / runes.length) * Math.PI * 2 + time * 0.15;
      ctx.fillText(runes[i], cx + Math.cos(angle) * (radius + 18), cy + Math.sin(angle) * (radius + 18));
    }
  } else if (theme === "ANIME") {
    ctx.strokeStyle = "#f5d76e";
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = "rgba(244,114,182,0.8)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 32, time, time + Math.PI * 1.3);
    ctx.stroke();
  } else if (theme === "MITOLOGIA") {
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 36, 0, Math.PI * 2);
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2, true);
    ctx.fillStyle = "#f7f3ea";
    ctx.fill("evenodd");
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 36, 0, Math.PI * 2);
    ctx.strokeStyle = "#c6a15b";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = "#1d4e89";
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (radius + 18), cy + Math.sin(a) * (radius + 18), 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme === "TOON") {
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#111";
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (radius + 18), cy + Math.sin(a) * (radius + 18), 14, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? "#facc15" : "#ef4444";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#111";
      ctx.stroke();
    }
  } else {
    const chrome = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
    chrome.addColorStop(0, "#e5e7eb");
    chrome.addColorStop(0.5, "#93c5fd");
    chrome.addColorStop(1, "#f9a8d4");
    ctx.strokeStyle = chrome;
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.setLineDash([18, 10]);
    ctx.lineDashOffset = -time * 40;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function paintThemePointer(ctx: CanvasRenderingContext2D, theme: ThemeId) {
  const { cx, radius } = WHEEL;
  const tipY = 980 - radius - 8;
  ctx.save();
  ctx.translate(cx, tipY);
  ctx.beginPath();
  if (theme === "MITOLOGIA") {
    ctx.moveTo(0, 70);
    ctx.lineTo(-16, 18);
    ctx.lineTo(-6, 18);
    ctx.lineTo(-6, -8);
    ctx.lineTo(6, -8);
    ctx.lineTo(6, 18);
    ctx.lineTo(16, 18);
  } else if (theme === "ANIME") {
    ctx.moveTo(0, 78);
    ctx.lineTo(14, 8);
    ctx.lineTo(0, 22);
    ctx.lineTo(-14, 8);
  } else if (theme === "TOON") {
    ctx.moveTo(-18, 10);
    ctx.lineTo(22, 28);
    ctx.lineTo(-4, 34);
    ctx.lineTo(-18, 62);
  } else if (theme === "Y2K") {
    ctx.moveTo(0, 8);
    ctx.lineTo(18, 28);
    ctx.lineTo(8, 28);
    ctx.lineTo(8, 58);
    ctx.lineTo(-8, 58);
    ctx.lineTo(-8, 28);
    ctx.lineTo(-18, 28);
  } else {
    ctx.moveTo(0, 74);
    ctx.lineTo(-8, 20);
    ctx.lineTo(0, 0);
    ctx.lineTo(8, 20);
  }
  ctx.closePath();
  ctx.fillStyle = theme === "TOON" ? "#ffffff" : theme === "MITOLOGIA" ? "#e8c872" : theme === "ANIME" ? "#fef08a" : "#f8f1e4";
  ctx.strokeStyle = theme === "TOON" ? "#111" : "#3f2a12";
  ctx.lineWidth = theme === "TOON" ? 6 : 2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function paintThemeFx(ctx: CanvasRenderingContext2D, theme: ThemeId, time: number, spinSpeed: number, landedAgo: number) {
  const { cx, cy, radius } = WHEEL;
  if (theme === "RPG" && spinSpeed < 1.2 && spinSpeed > 0) {
    ctx.fillStyle = `rgba(250,204,21,${0.15 + (1 - spinSpeed) * 0.25})`;
    for (let i = 0; i < 10; i++) {
      const a = time * 3 + i;
      ctx.fillRect(cx + Math.cos(a) * (radius - 20), cy + Math.sin(a) * (radius - 20), 4, 4);
    }
  }
  if (theme === "ANIME" && landedAgo > 0 && landedAgo < 0.45) {
    ctx.strokeStyle = `rgba(253,224,71,${1 - landedAgo / 0.45})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + landedAgo * 80, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (theme === "MITOLOGIA" && landedAgo > 0 && landedAgo < 0.6) {
    ctx.fillStyle = `rgba(255,214,102,${0.25 * (1 - landedAgo / 0.6)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (theme === "Y2K" && spinSpeed === 0 && landedAgo < 1.2) {
    const blink = Math.floor(time * 6) % 2 === 0;
    if (blink) {
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 6;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
