export const STATUSES = [
  "Direncanakan",
  "Scripting",
  "Shooting",
  "Editing",
  "Desain",
  "Review",
  "Siap Tayang",
  "Published",
];
export const STATUS_COLORS = [
  "slate",
  "purple",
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
export function summarize(idea) {
  return [
    ["Ide", idea.title],
    ["Angle", idea.angle],
    ["Konsep", idea.concept],
    ["Referensi", idea.reference],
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
      label: "Script final",
      done: content.scriptFinal && !!docText(content.script).trim(),
    },
    {
      label: content.format === "Carousel" ? "Slide final" : "Video final",
      done: !!content.finalUrl,
    },
    { label: "Thumbnail", done: !!content.thumbnail },
    { label: "Judul upload", done: !!content.uploadTitle?.trim() },
    { label: "Caption", done: !!content.caption?.trim() },
  ];
}
export function newContent(idea, items) {
  return {
    id: uuid(),
    code: nextCode(items, "VID"),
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
    updatedAt: new Date().toISOString(),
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
      (c) => !["Siap Tayang", "Published"].includes(c.status),
    ).length,
    ready: data.contents.filter((c) => c.status === "Siap Tayang").length,
    published: data.contents.filter((c) => inWeek(c.publishedAt, start)).length,
    completed: data.contents.filter((c) => inWeek(c.completedAt, start)).length,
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
  weeklyTarget: 3,
  ideas: ["Michelin Guide", "Godzilla", "Underdog Effect", "Kota & Emosi"].map(
    (title, n) => ({
      id: uuid(),
      code: `IDEA-${String(n + 1).padStart(3, "0")}`,
      title,
      angle: "",
      concept: "",
      reference: "",
      createdAt: new Date().toISOString(),
    }),
  ),
  contents: [],
});
export function validateBackup(value) {
  if (
    value?.schemaVersion !== 1 ||
    typeof value.workspaceName !== "string" ||
    !Number.isInteger(value.weeklyTarget) ||
    value.weeklyTarget < 1 ||
    value.weeklyTarget > 100 ||
    !Array.isArray(value.ideas) ||
    !Array.isArray(value.contents)
  )
    throw Error("Format backup tidak dikenali.");
  const unique = (items, key) =>
    new Set(items.map((x) => x[key])).size === items.length;
  if (
    !unique(value.ideas, "id") ||
    !unique(value.ideas, "code") ||
    !unique(value.contents, "id") ||
    !unique(value.contents, "code")
  )
    throw Error("Backup memiliki ID duplikat.");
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
      throw Error("Data ide tidak valid.");
  for (const c of value.contents) {
    if (c.format && !["Video", "Carousel"].includes(c.format))
      throw Error("Format konten tidak valid.");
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
      throw Error("Preview slide tidak valid.");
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
      !/^VID-\d+$/.test(c.code) ||
      !value.ideas.some((i) => i.id === c.ideaId) ||
      !STATUSES.includes(c.status) ||
      !docValid(c.script) ||
      typeof c.scriptFinal !== "boolean" ||
      !Array.isArray(c.versions) ||
      !c.versions.every((v) => typeof v.at === "string" && docValid(v.doc))
    )
      throw Error("Data konten tidak valid.");
    if (
      safeUrl(c.footageUrl) === null ||
      safeUrl(c.finalUrl) === null ||
      (c.thumbnail &&
        !/^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(
          c.thumbnail,
        ))
    )
      throw Error("Ada link atau gambar tidak valid dalam backup.");
  }
  return value;
}
