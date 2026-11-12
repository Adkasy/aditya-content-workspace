export const STATUSES = [
  "Planned",
  "Scripting",
  "Shooting",
  "Editing",
  "Review",
  "Ready",
  "Published",
];
export const STATUS_COLORS = [
  "slate",
  "blue",
  "orange",
  "purple",
  "blue",
  "teal",
  "green",
];
export const emptyDoc = () => ({
  type: "doc",
  content: [{ type: "paragraph" }],
});
export const uuid = () => crypto.randomUUID();
export function nextCode(items, prefix) {
  const max = items.reduce(
    (n, item) => Math.max(n, Number(item.code?.split("-").pop()) || 0),
    0,
  );
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}
export function sortContents(items, order = "id-asc") {
  const idNumber = (content) => Number(content.code?.split("-").pop()) || 0;
  const byId = (a, b) => idNumber(a) - idNumber(b);
  return [...items].sort((a, b) => {
    if (order === "id-desc") return byId(b, a);
    if (order === "date-asc" || order === "date-desc") {
      if (!a.releaseDate) return b.releaseDate ? 1 : byId(a, b);
      if (!b.releaseDate) return -1;
      const comparison = a.releaseDate.localeCompare(b.releaseDate);
      return (order === "date-asc" ? comparison : -comparison) || byId(a, b);
    }
    if (order === "updated-desc")
      return (b.updatedAt || "").localeCompare(a.updatedAt || "") || byId(a, b);
    return byId(a, b);
  });
}
export function summarize(idea) {
  return [
    ["Idea", idea.title],
    ["Angle", idea.angle],
    ["Concept", idea.concept],
    ["References", idea.reference],
  ]
    .filter(([, v]) => v?.trim())
    .map(([k, v]) => `• ${k}: ${v.trim()}`)
    .join("\n");
}
export function docText(node) {
  return (
    node?.text ||
    (node?.content || []).map(docText).join(node?.type === "doc" ? "\n" : "")
  );
}
export function readiness(content) {
  return [
    {
      label: "Final script",
      done: content.scriptFinal && !!docText(content.script).trim(),
    },
    {
      label: content.format === "Carousel" ? "Final slides" : "Final video",
      done: !!content.finalUrl,
    },
    { label: "Thumbnail", done: !!content.thumbnail },
    { label: "Upload title", done: !!content.uploadTitle?.trim() },
    { label: "Caption", done: !!content.caption?.trim() },
  ];
}
export function newContent(idea, items) {
  const now = new Date().toISOString();
  return {
    id: uuid(),
    code: nextCode(items, "CONTENT"),
    ideaId: idea.id,
    title: idea.title,
    format: "Video",
    slides: [],
    status: STATUSES[0],
    releaseDate: "",
    releaseTime: "19:00",
    completedAt: "",
    publishedAt: "",
    footageUrl: "",
    finalUrl: "",
    uploadTitle: "",
    caption: "",
    thumbnail: "",
    script: emptyDoc(),
    scriptFinal: false,
    versions: [],
    createdAt: now,
    updatedAt: now,
  };
}
export function dateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function formatDisplayDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || "")) return "";
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
export function mondayOf(key = dateKey()) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
export function addDays(key, days) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function inWeek(key, start) {
  return !!key && key >= start && key < addDays(start, 7);
}
export function metrics(data, start) {
  return {
    idle: data.ideas.filter(
      (i) => !data.contents.some((c) => c.ideaId === i.id),
    ).length,
    active: data.contents.filter(
      (c) => !["Ready", "Published"].includes(c.status),
    ).length,
    ready: data.contents.filter((c) => c.status === "Ready").length,
    published: data.contents.filter(
      (c) => c.status === "Published" && inWeek(c.publishedAt, start),
    ).length,
    completed: data.contents.filter(
      (c) =>
        ["Ready", "Published"].includes(c.status) &&
        inWeek(c.completedAt, start),
    ).length,
  };
}
export function safeUrl(value) {
  if (!value?.trim()) return "";
  try {
    const u = new URL(value.trim());
    return ["http:", "https:"].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}
export const seed = () => ({
  schemaVersion: 1,
  workspaceName: "Aditya",
  profileName: "Aditya",
  weeklyTarget: 3,
  ideas: [],
  contents: [],
});
export function validateBackup(value) {
  value = migrateWorkspace(value);
  if (
    value?.schemaVersion !== 1 ||
    typeof value.workspaceName !== "string" ||
    typeof value.profileName !== "string" ||
    !Number.isInteger(value.weeklyTarget) ||
    value.weeklyTarget < 1 ||
    value.weeklyTarget > 100 ||
    !Array.isArray(value.ideas) ||
    !Array.isArray(value.contents)
  )
    throw Error("Unrecognized backup format.");
  const unique = (items, key) =>
    new Set(items.map((x) => x[key])).size === items.length;
  if (
    !unique(value.ideas, "id") ||
    !unique(value.ideas, "code") ||
    !unique(value.contents, "id") ||
    !unique(value.contents, "code")
  )
    throw Error("Backup contains duplicate IDs.");
  const docValid = (node) =>
    node &&
    typeof node === "object" &&
    [
      "doc",
      "paragraph",
      "text",
      "heading",
      "bulletList",
      "orderedList",
      "listItem",
      "blockquote",
      "codeBlock",
      "hardBreak",
      "horizontalRule",
    ].includes(node.type) &&
    (!node.text || typeof node.text === "string") &&
    (!node.content ||
      (Array.isArray(node.content) && node.content.every(docValid)));
  for (const i of value.ideas)
    if (
      !["id", "code", "title", "angle", "concept", "reference"].every(
        (k) => typeof i[k] === "string",
      ) ||
      !/^IDEA-\d+$/.test(i.code)
    )
      throw Error("Invalid idea data.");
  for (const c of value.contents) {
    if (c.format && !["Video", "Carousel"].includes(c.format))
      throw Error("Invalid content format.");
    if (
      c.slides &&
      (!Array.isArray(c.slides) ||
        !c.slides.every(
          (s) =>
            typeof s.id === "string" &&
            typeof s.title === "string" &&
            /^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(
              s.image,
            ),
        ))
    )
      throw Error("Invalid slide preview.");
    if (
      ![
        "id",
        "code",
        "title",
        "releaseDate",
        "releaseTime",
        "completedAt",
        "publishedAt",
        "uploadTitle",
        "caption",
        "thumbnail",
        "footageUrl",
        "finalUrl",
      ].every((k) => typeof c[k] === "string") ||
      !/^CONTENT-\d+$/.test(c.code) ||
      !value.ideas.some((i) => i.id === c.ideaId) ||
      !STATUSES.includes(c.status) ||
      !docValid(c.script) ||
      typeof c.scriptFinal !== "boolean" ||
      !Array.isArray(c.versions) ||
      !c.versions.every((v) => typeof v.at === "string" && docValid(v.doc))
    )
      throw Error("Invalid content data.");
    if (
      safeUrl(c.footageUrl) === null ||
      safeUrl(c.finalUrl) === null ||
      (c.thumbnail &&
        !/^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(
          c.thumbnail,
        ))
    )
      throw Error("Backup contains an invalid link or image.");
  }
  return value;
}
export function migrateWorkspace(value) {
  if (!value || !Array.isArray(value.contents)) return value;
  const statusMap = {
    Direncanakan: "Planned",
    Desain: "Review",
    Design: "Review",
    "Siap Tayang": "Ready",
  };
  return {
    ...value,
    profileName: typeof value.profileName === "string" ? value.profileName : value.workspaceName,
    contents: value.contents.map((c) => ({
      ...c,
      code: c.code?.replace(/^VID-(\d+)$/, "CONTENT-$1"),
      status: statusMap[c.status] || c.status,
    })),
  };
}
