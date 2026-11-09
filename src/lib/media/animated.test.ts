import assert from "node:assert/strict";
import { frameIndexAt } from "./animated";
import { MEMES_PRESET } from "../presets/memes";
import { existsSync } from "node:fs";
import path from "node:path";

// Três quadros de 100, 50 e 150 ms: o loop dura 300 ms.
const ends = [100, 150, 300];
assert.equal(frameIndexAt(ends, 300, 0), 0);
assert.equal(frameIndexAt(ends, 300, 99), 0);
assert.equal(frameIndexAt(ends, 300, 100), 1);
assert.equal(frameIndexAt(ends, 300, 149), 1);
assert.equal(frameIndexAt(ends, 300, 299), 2);
assert.equal(frameIndexAt(ends, 300, 300), 0, "volta ao início no loop");
assert.equal(frameIndexAt(ends, 300, 1310), 1);
assert.equal(frameIndexAt([100], 100, 5000), 0);

assert.ok(MEMES_PRESET.length >= 120);
assert.equal(new Set(MEMES_PRESET.map((meme) => meme.titulo)).size, MEMES_PRESET.length, "título repetido");
const raridades = ["comum", "incomum", "lendario", "mitico", "aura", "ego"];
for (const tag of raridades) assert.ok(MEMES_PRESET.filter((meme) => meme.tags.includes(tag)).length >= 4, `poucos memes ${tag}`);
for (const meme of MEMES_PRESET) {
  assert.ok(existsSync(path.join(process.cwd(), "public", meme.arquivo)), `falta ${meme.arquivo}`);
  assert.equal(meme.tags.filter((tag) => raridades.includes(tag)).length, 1, `${meme.titulo} precisa de uma raridade`);
  assert.ok(meme.audio && meme.audioMs, `${meme.titulo} sem áudio`);
  assert.ok(existsSync(path.join(process.cwd(), "public", meme.audio)), `falta ${meme.audio}`);
  assert.ok(meme.audioMs > 0 && meme.audioMs <= 3000, `${meme.titulo}: áudio com ${meme.audioMs} ms`);
}
console.log("animated ok", MEMES_PRESET.length, "memes");
