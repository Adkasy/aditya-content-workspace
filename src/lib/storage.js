import { openDB } from "idb";
import { migrateWorkspace } from "./model.js";
import { supabase } from "./supabase.js";
import { mergeWorkspace, sameWorkspace } from "./mergeWorkspace.js";
const db = openDB("aditya-content-workspace", 1, {
  upgrade(db) {
    db.createObjectStore("workspace");
  },
});
const revisions = new Map();
const baselines = new Map();
const queues = new Map();

export async function loadWorkspace(accessToken, { demo = false } = {}) {
  if (demo) return migrateWorkspace(await (await db).get("workspace", "demo"));
  if (!supabase) return migrateWorkspace(await (await db).get("workspace", "current"));
  const { data, error } = await supabase.rpc("get_shared_workspace", {
    access_token: accessToken,
  }).maybeSingle();
  if (error) throw error;
  if (!data) throw Error("Private workspace link is invalid. Open the link again or choose another one.");
  revisions.set(accessToken, data.revision);
  const snapshot = migrateWorkspace(data.snapshot);
  baselines.set(accessToken, snapshot);
  return snapshot;
}

export async function saveWorkspace(value, accessToken, { demo = false } = {}) {
  if (demo) {
    await (await db).put("workspace", value, "demo");
    return value;
  }
  await (await db).put("workspace", value, "current");
  if (!supabase) return value;
  const submittedBase = baselines.get(accessToken);
  const previous = queues.get(accessToken) || Promise.resolve();
  const task = previous.catch(() => {}).then(async () => {
    let baseline = baselines.get(accessToken);
    let candidate = submittedBase && baseline && !sameWorkspace(submittedBase, baseline)
      ? mergeWorkspace(submittedBase, value, baseline)
      : value;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (sameWorkspace(candidate, baseline)) return candidate;
      const { data, error } = await supabase.rpc("save_shared_workspace", {
        access_token: accessToken,
        expected_revision: revisions.get(accessToken) ?? 0,
        new_snapshot: candidate,
      });
      if (!error) {
        revisions.set(accessToken, data);
        baselines.set(accessToken, candidate);
        await (await db).put("workspace", candidate, "current");
        return candidate;
      }
      if (error.code !== "P0001") throw error;
      const latest = await supabase.rpc("get_shared_workspace", {
        access_token: accessToken,
      }).maybeSingle();
      if (latest.error) throw latest.error;
      if (!latest.data) throw Error("Private workspace link is invalid.");
      baseline = migrateWorkspace(latest.data.snapshot);
      candidate = mergeWorkspace(submittedBase, value, baseline);
      revisions.set(accessToken, latest.data.revision);
      baselines.set(accessToken, baseline);
    }
    throw Error("Workspace kept changing. Try saving again in a moment.");
  });
  queues.set(accessToken, task);
  return task;
}
export async function makeThumbnail(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw Error("Maximum file size is 10 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.88);
}
