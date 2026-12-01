import assert from "node:assert/strict";
import { LIMITE_ROTULO, contraste } from "../color/shade";
import { CATEGORIAS_CATALOGO, ROLETAS_CATALOGO, pesosEspalhados, projetosCatalogo, resumoCatalogo } from "./catalogo";
import { THEMES } from "../../components/wheel/theme-paint";
import { FONT_OPTIONS } from "../fonts";


assert.deepEqual(pesosEspalhados(15), [2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000]);
assert.deepEqual(pesosEspalhados(6), [2, 20, 75, 150, 450, 1000]);

assert.equal(ROLETAS_CATALOGO.length, 2);
for (const roleta of ROLETAS_CATALOGO) {
  assert.equal(roleta.atributos.length, 10, `${roleta.nome} deve ter 10 atributos`);
  assert.ok(roleta.descricao.length >= 80, `${roleta.nome} precisa de uma descrição de tema`);
  assert.ok(THEMES.some((tema) => tema.id === roleta.tema), `${roleta.nome}: tema ${roleta.tema}`);
  assert.ok(FONT_OPTIONS.some((fonte) => fonte.name === roleta.fonte), `${roleta.nome}: fonte ${roleta.fonte}`);
  // Os marcadores do modelo de prompt precisam apontar para atributos que existem.
  const titulos = new Set(roleta.atributos.map((atributo) => atributo.titulo));
  for (const [, chave] of roleta.revelacao.prompt.matchAll(/\{([^{}:]+)(?::[^{}]+)?\}/g)) {
    assert.ok(chave === "ficha" || chave === "roleta" || titulos.has(chave), `${roleta.nome}: marcador {${chave}} sem atributo`);
  }
}

const nomes = new Set<string>();
for (const categoria of CATEGORIAS_CATALOGO) {
  assert.equal(nomes.has(categoria.nome), false, `${categoria.nome} repetido`);
  nomes.add(categoria.nome);
  assert.ok(categoria.descricao.trim().length > 10, `${categoria.nome} sem descrição`);

  const vistos = new Set<string>();
  const usos = new Map<string, number>();
  let anterior = 0;
  for (const item of categoria.itens) {
    assert.ok([...item.nome].length <= LIMITE_ROTULO, `${categoria.nome}: ${item.nome}`);
    assert.ok(item.descricao.trim().length > 10, `${categoria.nome}: ${item.nome} sem descrição`);
    assert.equal(vistos.has(item.nome), false, `${categoria.nome} repete ${item.nome}`);
    vistos.add(item.nome);
    assert.ok(item.peso > anterior, `${categoria.nome}: peso não sobe em ${item.nome}`);
    anterior = item.peso;
    usos.set(item.corFundo, (usos.get(item.corFundo) ?? 0) + 1);
    assert.ok(contraste(item.corFundo, item.corLetra) >= 4.5, `${item.nome} sem contraste`);
  }
  assert.equal(categoria.itens[0].peso, 2);
  assert.equal(categoria.itens.at(-1)!.peso, 1000);
  for (const [cor, vezes] of usos) assert.ok(vezes <= 2, `${categoria.nome} repete ${cor}`);
}

for (const projeto of projetosCatalogo()) {
  assert.equal(projeto.revelacaoAtiva, true);
  for (const titulo of projeto.categorias) assert.ok(nomes.has(titulo), `${projeto.nome} usa ${titulo}, que não existe`);
}

console.log("catálogo ok", resumoCatalogo());
