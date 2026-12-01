import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** Grava um arquivo enviado em public/uploads e devolve a URL pública. */
export async function saveUpload(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "arquivo";
  const name = `${Date.now()}-${safe}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  const ext = path.extname(name).toLowerCase();
  const tipo = ext === ".gif" ? "GIF" : ext === ".mp4" || ext === ".webm" ? "VIDEO" : "IMAGE";
  return { url: `/uploads/${name}`, tipo };
}
