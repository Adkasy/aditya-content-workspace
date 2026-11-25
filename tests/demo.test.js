import test from "node:test";
import assert from "node:assert/strict";
import { createDemoWorkspace } from "../src/lib/demoWorkspace.js";
import { metrics, mondayOf, validateBackup } from "../src/lib/model.js";

test("demo workspace has valid fictional records and a current-week dashboard", () => {
  const today = "2026-11-25";
  const demo = createDemoWorkspace(today);
  assert.deepEqual(validateBackup(demo), demo);
  assert.equal(demo.profileName, "Demo Creator");
  assert.equal(demo.ideas.length, 7);
  assert.equal(demo.contents.length, 8);
  assert.equal(new Set(demo.contents.map((post) => post.code)).size, 8);
  assert.equal(metrics(demo, mondayOf(today)).published, 1);
  assert.equal(metrics(demo, mondayOf(today)).idle, 1);
});
