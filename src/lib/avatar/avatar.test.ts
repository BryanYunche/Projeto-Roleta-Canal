import assert from "node:assert/strict";
import { FORMAS_BOCA, bocaNoInstante, type MarcaBoca } from "./boca";
import { piscada, poseDoAvatar } from "./pose";
import { EMOCOES } from "../roulette/types";

const soma = (boca: Record<string, number>) => Object.values(boca).reduce((a, b) => a + b, 0);
const marcas: MarcaBoca[] = [{ t: 0, forma: "X" }, { t: 0.3, forma: "D" }, { t: 0.8, forma: "A" }, { t: 1.2, forma: "F" }, { t: 1.6, forma: "X" }];

// Aberta na vogal, fechada no M/P/B, no silêncio e fora da fala.
assert.ok(bocaNoInstante(marcas, 0.55, 2, 1).aa > 0.95);
assert.equal(soma(bocaNoInstante(marcas, 1, 2, 1)), 0);
assert.ok(bocaNoInstante(marcas, 1.4, 2, 1).ou > 0.8);
assert.equal(soma(bocaNoInstante(marcas, 1.9, 2, 1)), 0);
assert.equal(soma(bocaNoInstante(marcas, 2.5, 2, 1)), 0);
assert.equal(soma(bocaNoInstante(marcas, -0.1, 2, 1)), 0);
// Troca suave: na fronteira, as duas formas se misturam.
const meio = bocaNoInstante(marcas, 0.8, 2, 1).aa;
assert.ok(meio > 0.1 && meio < 0.9, `transição brusca (${meio})`);
// Sem Rhubarb, a boca segue o volume; voz mais alta abre mais.
assert.ok(bocaNoInstante(null, 0.5, 2, 0.9).aa > bocaNoInstante(null, 0.5, 2, 0.2).aa);
assert.equal(soma(bocaNoInstante(null, 0.5, 2, 0)), 0);
for (const forma of FORMAS_BOCA) for (const valor of Object.values(bocaNoInstante([{ t: 0, forma }], 1, 2, 1))) assert.ok(valor >= 0 && valor <= 1);

// A mesma entrada dá a mesma pose, e tudo fica em faixas válidas.
for (const humor of EMOCOES) {
  for (let t = 0; t < 12; t += 0.37) {
    const entrada = { tempo: t, humor, anterior: "neutro" as const, ha: t, fala: { elapsed: t % 2, duracao: 2, volume: 0.7, boca: marcas } };
    const pose = poseDoAvatar(entrada);
    assert.deepEqual(pose, poseDoAvatar(entrada));
    for (const valor of Object.values(pose.expressoes)) assert.ok(valor >= 0 && valor <= 1, `${humor} fora da faixa`);
    for (const osso of Object.values(pose.ossos)) for (const eixo of osso) assert.ok(Number.isFinite(eixo) && Math.abs(eixo) < 2.6);
  }
}
// Cada emoção tem um rosto próprio, e a troca começa no rosto anterior.
const rosto = (humor: (typeof EMOCOES)[number], anterior: (typeof EMOCOES)[number], ha: number) => poseDoAvatar({ tempo: 0.4, humor, anterior, ha, fala: null });
assert.ok(rosto("choque", "neutro", 1).expressoes.surprised > 0.9);
assert.ok(rosto("triste", "neutro", 1).expressoes.sad > 0.9);
assert.ok(rosto("rindo", "neutro", 1).expressoes.happy > 0.9);
assert.equal(rosto("choque", "triste", 0).expressoes.sad, 1);
assert.equal(rosto("choque", "triste", 0).expressoes.surprised, 0);
const rostos = EMOCOES.map((humor) => JSON.stringify(rosto(humor, humor, 1)));
assert.equal(new Set(rostos).size, EMOCOES.length);
// Pisca, mas não fica de olho fechado.
const abertos = Array.from({ length: 700 }, (_, i) => piscada(i * 0.05));
assert.ok(abertos.some((v) => v > 0.7) && abertos.filter((v) => v > 0).length < 70);

console.log("avatar ok");
