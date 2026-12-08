import assert from "node:assert/strict";
import { lerValor } from "./envArquivo";
import { aplicarLinha } from "./servicos";

const base = "DATABASE_URL=\"file:./dev.db\"\nROULETTE_API_URL=\"http://localhost:3000\"\n";

const comClaude = aplicarLinha(base, "ANTHROPIC_API_KEY", "sk-ant-teste");
assert.match(comClaude, /ANTHROPIC_API_KEY="sk-ant-teste"/);
assert.match(comClaude, /DATABASE_URL=/);

const trocada = aplicarLinha(comClaude, "ANTHROPIC_API_KEY", "sk-ant-nova");
assert.equal(trocada.match(/ANTHROPIC_API_KEY=/g)?.length, 1);
assert.match(trocada, /sk-ant-nova/);

const sem = aplicarLinha(trocada, "ANTHROPIC_API_KEY", "");
assert.equal(sem.includes("ANTHROPIC_API_KEY"), false);
assert.match(sem, /ROULETTE_API_URL=/);

assert.equal(lerValor(comClaude, "ANTHROPIC_API_KEY"), "sk-ant-teste");
assert.equal(lerValor(base, "ANTHROPIC_API_KEY"), "");
assert.equal(lerValor("GEMINI_API_KEY=abc\n", "GEMINI_API_KEY"), "abc");

console.log("servicos ok");
