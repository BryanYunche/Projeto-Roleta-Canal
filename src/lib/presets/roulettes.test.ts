import assert from "node:assert/strict";
import { LIMITE_ROTULO, contraste } from "../color/shade";
import { PESOS, PRESET_ROLETAS, resumoPresets } from "./roulettes";

const resumo = resumoPresets();
assert.equal(resumo.roletas, 48);
assert.equal(resumo.atributos, 720);
assert.deepEqual(resumo.porUniverso, { RPG: 12, MITOLOGIA: 12, DESENHO: 12, ANIME: 12 });

const nomes = new Set(PRESET_ROLETAS.map((roleta) => roleta.nome));
assert.equal(nomes.size, 48);

for (const roleta of PRESET_ROLETAS) {
  assert.equal(roleta.itens.length, 15);
  const vistos = new Set<string>();
  const usos = new Map<string, number>();
  roleta.itens.forEach((item, index) => {
    assert.equal(item.peso, PESOS[index]);
    assert.equal(item.memeTag, ["comum", "comum", "comum", "comum", "incomum", "incomum", "incomum", "lendario", "lendario", "lendario", "mitico", "mitico", "aura", "aura", "ego"][index]);
    assert.equal(item.tipoLetra, roleta.tipoLetra);
    assert.ok([...item.nome].length <= LIMITE_ROTULO, `${roleta.nome}: ${item.nome}`);
    assert.equal(vistos.has(item.nome), false, `${roleta.nome} repete ${item.nome}`);
    vistos.add(item.nome);
    usos.set(item.corFundo, (usos.get(item.corFundo) ?? 0) + 1);
    assert.ok(contraste(item.corFundo, item.corLetra) >= 4.5, `${item.nome} ${item.corFundo} ${item.corLetra}`);
  });
  for (const [cor, vezes] of usos) assert.ok(vezes <= 2, `${roleta.nome} repete ${cor} ${vezes} vezes`);
}

const fonte = Object.fromEntries(PRESET_ROLETAS.map((roleta) => [roleta.universo, roleta.tipoLetra]));
assert.deepEqual(fonte, {
  RPG: "Cinzel",
  MITOLOGIA: "Cinzel Decorative",
  DESENHO: "Bangers",
  ANIME: "Rajdhani",
});
assert.equal(PRESET_ROLETAS.find((roleta) => roleta.universo === "DESENHO")?.tema, "TOON");
assert.equal(PRESET_ROLETAS.find((roleta) => roleta.nome === "Anime · Força")?.itens[14].nome, "Soco Sério");
assert.equal(PRESET_ROLETAS.find((roleta) => roleta.nome === "RPG · Raça")?.itens[0].peso, 2);

console.log("presets ok", resumo);
