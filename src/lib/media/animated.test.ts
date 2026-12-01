import assert from "node:assert/strict";
import { frameIndexAt } from "./animated";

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

console.log("animated ok");
