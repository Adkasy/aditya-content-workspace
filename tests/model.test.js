import test from "node:test";
import assert from "node:assert/strict";
import {
  nextCode,
  sortContents,
  summarize,
  metrics,
  readiness,
  safeUrl,
  mondayOf,
  addDays,
  formatDisplayDate,
  seed,
  newContent,
  validateBackup,
} from "../src/lib/model.js";
const workspaceWithIdea = () => {
  const d = seed();
  d.ideas.push({
    id: "idea-1",
    code: "IDEA-001",
    title: "A personal idea",
    angle: "",
    concept: "",
    reference: "",
    createdAt: "2026-11-11T00:00:00.000Z",
  });
  return d;
};
test("IDs do not collide after rows are removed", () =>
  assert.equal(
    nextCode([{ code: "CONTENT-002" }, { code: "CONTENT-008" }], "CONTENT"),
    "CONTENT-009",
  ));
test("content sort keeps unscheduled posts last and orders IDs numerically", () => {
  const items = [
    { code: "CONTENT-010", releaseDate: "", updatedAt: "2026-11-10" },
    { code: "CONTENT-002", releaseDate: "2026-11-13", updatedAt: "2026-11-09" },
    { code: "CONTENT-003", releaseDate: "2026-11-10", updatedAt: "2026-11-11" },
  ];
  assert.deepEqual(
    sortContents(items, "id-asc").map((x) => x.code),
    ["CONTENT-002", "CONTENT-003", "CONTENT-010"],
  );
  assert.deepEqual(
    sortContents(items, "id-desc").map((x) => x.code),
    ["CONTENT-010", "CONTENT-003", "CONTENT-002"],
  );
  assert.deepEqual(
    sortContents(items, "date-asc").map((x) => x.code),
    ["CONTENT-003", "CONTENT-002", "CONTENT-010"],
  );
  assert.deepEqual(
    sortContents(items, "date-desc").map((x) => x.code),
    ["CONTENT-002", "CONTENT-003", "CONTENT-010"],
  );
  assert.deepEqual(
    sortContents(items, "updated-desc").map((x) => x.code),
    ["CONTENT-003", "CONTENT-010", "CONTENT-002"],
  );
  assert.equal(items[0].code, "CONTENT-010");
});
test("summary skips empty inputs and preserves user wording", () =>
  assert.equal(
    summarize({
      title: " Godzilla ",
      angle: "",
      concept: "Percakapan personal",
    }),
    "• Idea: Godzilla\n• Concept: Percakapan personal",
  ));
test("weekly metrics count actual dates, not planned releases", () => {
  const d = {
    ideas: [{ id: "a" }, { id: "b" }],
    contents: [
      {
        ideaId: "a",
        status: "Ready",
        releaseDate: "2026-11-10",
        completedAt: "2026-11-09",
        publishedAt: "",
      },
      {
        ideaId: "a",
        status: "Published",
        completedAt: "2026-11-08",
        publishedAt: "2026-11-10",
      },
    ],
  };
  assert.deepEqual(metrics(d, "2026-11-09"), {
    idle: 1,
    active: 0,
    ready: 1,
    published: 1,
    completed: 1,
  });
});
test("weekly chart counts follow the current production status", () => {
  const data = {
    ideas: [{ id: "idea" }],
    contents: [
      {
        ideaId: "idea",
        status: "Ready",
        completedAt: "2026-11-11",
        publishedAt: "",
      },
    ],
  };
  assert.equal(metrics(data, "2026-11-09").completed, 1);
  data.contents[0].status = "Editing";
  assert.equal(metrics(data, "2026-11-09").completed, 0);
  data.contents[0].status = "Published";
  data.contents[0].publishedAt = "2026-11-11";
  assert.equal(metrics(data, "2026-11-09").completed, 1);
  assert.equal(metrics(data, "2026-11-09").published, 1);
  data.contents[0].status = "Review";
  assert.equal(metrics(data, "2026-11-09").published, 0);
});
test("readiness never marks empty script final", () =>
  assert.equal(
    readiness({ scriptFinal: true, script: { type: "doc", content: [] } })[0]
      .done,
    false,
  ));
test("unsafe asset URLs are rejected", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(
    safeUrl("https://drive.google.com/a"),
    "https://drive.google.com/a",
  );
  assert.equal(safeUrl(""), "");
});
test("week and day boundaries cross months and years", () => {
  assert.equal(mondayOf("2027-01-03"), "2026-12-28");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
test("date fields display day before month with a readable month name", () => {
  assert.equal(formatDisplayDate("2026-11-11"), "11 Nov 2026");
  assert.equal(formatDisplayDate(""), "");
});
test("new workspaces start empty and content begins as a draft", () => {
  const d = seed();
  assert.equal(d.profileName, "Aditya");
  assert.equal(d.ideas.length, 0);
  assert.equal(d.contents.length, 0);
  const c = newContent(workspaceWithIdea().ideas[0], []);
  assert.equal(c.code, "CONTENT-001");
  assert.equal(c.scriptFinal, false);
  assert.equal(c.publishedAt, "");
  assert.equal(c.status, "Planned");
  assert.ok(!Number.isNaN(Date.parse(c.createdAt)));
  assert.equal(c.updatedAt, c.createdAt);
});
test("older workspace data keeps its name as the initial profile name", () => {
  const d = workspaceWithIdea();
  const name = d.workspaceName;
  delete d.profileName;
  const migrated = validateBackup(d);
  assert.equal(migrated.workspaceName, name);
  assert.equal(migrated.profileName, name);
});
test("backup roundtrips and rejects orphan references and executable links", () => {
  const d = workspaceWithIdea();
  d.contents = [newContent(d.ideas[0], [])];
  assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(d))), d);
  const bad = structuredClone(d);
  bad.contents[0].ideaId = "missing";
  assert.throws(() => validateBackup(bad));
  bad.contents[0].ideaId = d.ideas[0].id;
  bad.contents[0].finalUrl = "javascript:alert(1)";
  assert.throws(() => validateBackup(bad));
});
test("legacy Indonesian statuses migrate without changing user content", () => {
  const d = workspaceWithIdea();
  d.contents = [newContent(d.ideas[0], [])];
  d.contents[0].status = "Siap Tayang";
  d.contents[0].title = "Cerita pribadi saya";
  const migrated = validateBackup(d);
  assert.equal(migrated.contents[0].status, "Ready");
  assert.equal(migrated.contents[0].title, "Cerita pribadi saya");
  assert.equal(d.contents[0].status, "Siap Tayang");
});
test("legacy video IDs migrate without changing content references", () => {
  const d = workspaceWithIdea();
  d.contents = [newContent(d.ideas[0], [])];
  d.contents[0].code = "VID-007";
  const migrated = validateBackup(d);
  assert.equal(migrated.contents[0].code, "CONTENT-007");
  assert.equal(migrated.contents[0].ideaId, d.ideas[0].id);
  assert.equal(newContent(d.ideas[0], migrated.contents).code, "CONTENT-008");
});
