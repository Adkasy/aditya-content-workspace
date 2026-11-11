import { openDB } from "idb";
import { migrateWorkspace } from "./model.js";
import { supabase } from "./supabase.js";
const db = openDB("aditya-content-workspace", 1, {
  upgrade(db) {
    db.createObjectStore("workspace");
  },
});
const revisions = new Map();
const queues = new Map();
const localKey = (userId) => (userId ? `cloud:${userId}` : "current");

export async function loadWorkspace(userId) {
  if (!userId) return migrateWorkspace(await (await db).get("workspace", "current"));
  const { data, error } = await supabase
    .from("workspace_snapshots")
    .select("snapshot, revision")
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw error;
  revisions.set(userId, data?.revision ?? 0);
  return migrateWorkspace(data?.snapshot);
}

export async function saveWorkspace(value, userId) {
  await (await db).put("workspace", value, localKey(userId));
  if (!userId) return;
  const previous = queues.get(userId) || Promise.resolve();
  const task = previous.catch(() => {}).then(async () => {
    const { data, error } = await supabase.rpc("save_workspace_snapshot", {
      expected_revision: revisions.get(userId) ?? 0,
      new_snapshot: value,
    });
    if (error) throw error;
    revisions.set(userId, data);
  });
  queues.set(userId, task);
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
