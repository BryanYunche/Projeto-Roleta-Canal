import assert from "node:assert/strict";
import { LIMITE_ROTULO, contraste } from "../color/shade";
import { PRESET_ROLETAS } from "./roulettes";
import { CATEGORIAS_VIRAIS, ROLETAS_VIRAIS, pesosEspalhados, projetosVirais, resumoVirais } from "./virais";

assert.deepEqual(pesosEspalhados(15), [2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000]);
assert.deepEqual(pesosEspalhados(6), [2, 20, 75, 150, 450, 1000]);

const nomesBase = new Set(PRESET_ROLETAS.map((roleta) => roleta.nome));
const nomes = new Set<string>();
for (const categoria of CATEGORIAS_VIRAIS) {
  assert.equal(nomesBase.has(categoria.nome), false, `${categoria.nome} colide com o catálogo base`);
  assert.equal(nomes.has(categoria.nome), false, `${categoria.nome} repetido`);
  nomes.add(categoria.nome);

  const vistos = new Set<string>();
  const usos = new Map<string, number>();
  let anterior = 0;
  for (const item of categoria.itens) {
    assert.ok([...item.nome].length <= LIMITE_ROTULO, `${categoria.nome}: ${item.nome}`);
    assert.equal(vistos.has(item.nome), false, `${categoria.nome} repete ${item.nome}`);
    vistos.add(item.nome);
    assert.ok(item.peso > anterior, `${categoria.nome}: peso não sobe em ${item.nome}`);
    anterior = item.peso;
    usos.set(item.corFundo, (usos.get(item.corFundo) ?? 0) + 1);
    assert.ok(contraste(item.corFundo, item.corLetra) >= 4.5, `${item.nome} sem contraste`);
  }
  assert.equal(categoria.itens[0].peso, 2);
  assert.equal(categoria.itens.at(-1)!.peso, 1000);
  assert.equal(categoria.itens.at(-1)!.memeTag, "ego");
  for (const [cor, vezes] of usos) assert.ok(vezes <= 2, `${categoria.nome} repete ${cor}`);
}

for (const projeto of projetosVirais()) {
  assert.ok(projeto.categorias.length <= 12, `${projeto.nome} passa de 12 atributos`);
  for (const titulo of projeto.categorias) assert.ok(nomes.has(titulo), `${projeto.nome} usa ${titulo}, que não existe`);
}

assert.equal(ROLETAS_VIRAIS.length, 10);
console.log("virais ok", resumoVirais());
