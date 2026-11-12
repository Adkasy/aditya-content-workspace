import test from "node:test";
import assert from "node:assert/strict";
import { mergeWorkspace } from "../src/lib/mergeWorkspace.js";

const base = () => ({
  schemaVersion: 1,
  workspaceName: "Studio",
  profileName: "Aditya",
  weeklyTarget: 3,
  ideas: [{ id: "i1", title: "Idea" }],
  contents: [{ id: "c1", ideaId: "i1", title: "Title", caption: "" }],
});

test("profile and workspace names merge independently across devices", () => {
  const original = base();
  const draft = { ...original, profileName: "Adi" };
  const remote = { ...original, workspaceName: "Life at 30" };
  const merged = mergeWorkspace(original, draft, remote);
  assert.equal(merged.profileName, "Adi");
  assert.equal(merged.workspaceName, "Life at 30");
});

test("changes in two devices merge by field and preserve new records", () => {
  const original = base();
  const draft = structuredClone(original);
  draft.contents[0].title = "New title";
  const remote = structuredClone(original);
  remote.contents[0].caption = "New caption";
  remote.ideas.push({ id: "i2", title: "Another idea" });
  const merged = mergeWorkspace(original, draft, remote);
  assert.equal(merged.contents[0].title, "New title");
  assert.equal(merged.contents[0].caption, "New caption");
  assert.equal(merged.ideas.length, 2);
});

test("a local delete removes the record after a remote edit", () => {
  const original = base();
  const draft = structuredClone(original);
  draft.contents = [];
  const remote = structuredClone(original);
  remote.contents[0].title = "Edited elsewhere";
  assert.deepEqual(mergeWorkspace(original, draft, remote).contents, []);
});

test("a remote delete is not undone by an unchanged local copy", () => {
  const original = base();
  const remote = structuredClone(original);
  remote.contents = [];
  assert.deepEqual(mergeWorkspace(original, original, remote).contents, []);
});

test("deleting an idea also removes linked posts added elsewhere", () => {
  const original = base();
  const draft = structuredClone(original);
  draft.ideas = [];
  draft.contents = [];
  const remote = structuredClone(original);
  remote.contents.push({ id: "c2", ideaId: "i1", title: "New post" });
  const merged = mergeWorkspace(original, draft, remote);
  assert.deepEqual(merged.ideas, []);
  assert.deepEqual(merged.contents, []);
});
