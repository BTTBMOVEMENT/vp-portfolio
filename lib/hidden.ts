import { createDecipheriv, createHash, createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Hidden pages. This repository is public, so their files are stored encrypted in data/hidden, and the
// page's own address is the key: without the full link nobody can open them or learn what they are.
// scripts/hidden/pack.mjs writes the files; both sides must derive names and keys the same way.
const ROOT = path.join(process.cwd(), "data/hidden");

export async function readHidden(slug: string, file: string): Promise<Buffer | null> {
  const key = createHash("sha256").update(`hidden-page:${slug}`).digest();
  const name = createHmac("sha256", key).update(file).digest("hex").slice(0, 32);
  try {
    const data = await readFile(path.join(ROOT, name));
    const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
  } catch {
    return null;
  }
}
