import { openDB } from "idb";
import { migrateWorkspace } from "./model.js";
const db = openDB("aditya-content-workspace", 1, {
  upgrade(db) {
    db.createObjectStore("workspace");
  },
});
export const loadWorkspace = async () =>
  migrateWorkspace(await (await db).get("workspace", "current"));
export const saveWorkspace = async (value) =>
  (await db).put("workspace", value, "current");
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
