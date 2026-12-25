// Encrypts a folder (index.html and its files) into data/hidden for app/p/[...path].
// Usage: node scripts/hidden/pack.mjs <folder> <slug>
// The slug is the secret: end it in 16 or more random characters, and never write it in this repository.
import { createCipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const [folder, slug] = process.argv.slice(2);
if (!folder || !/^[a-z0-9-]{16,}$/i.test(slug ?? "")) throw new Error("usage: pack.mjs <folder> <slug of 16+ letters, digits or ->");

const out = path.join(import.meta.dirname, "../../data/hidden");
mkdirSync(out, { recursive: true });
const key = createHash("sha256").update(`hidden-page:${slug}`).digest();

for (const entry of readdirSync(folder, { recursive: true })) {
  if (!statSync(path.join(folder, entry)).isFile()) continue;
  const file = entry.split(path.sep).join("/");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(readFileSync(path.join(folder, entry))), cipher.final()]);
  const name = createHmac("sha256", key).update(file).digest("hex").slice(0, 32);
  writeFileSync(path.join(out, name), Buffer.concat([iv, cipher.getAuthTag(), body]));
}
