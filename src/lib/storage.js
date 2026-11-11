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

export async function loadWorkspace(accessToken) {
  if (!supabase) return migrateWorkspace(await (await db).get("workspace", "current"));
  const { data, error } = await supabase.rpc("get_shared_workspace", {
    access_token: accessToken,
  }).maybeSingle();
  if (error) throw error;
  if (!data) throw Error("Private workspace link is invalid. Open the link again or choose another one.");
  revisions.set(accessToken, data.revision);
  return migrateWorkspace(data.snapshot);
}

export async function saveWorkspace(value, accessToken) {
  await (await db).put("workspace", value, "current");
  if (!supabase) return;
  const previous = queues.get(accessToken) || Promise.resolve();
  const task = previous.catch(() => {}).then(async () => {
    const { data, error } = await supabase.rpc("save_shared_workspace", {
      access_token: accessToken,
      expected_revision: revisions.get(accessToken) ?? 0,
      new_snapshot: value,
    });
    if (error) throw error;
    revisions.set(accessToken, data);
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
