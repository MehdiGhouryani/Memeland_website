// AES-256-GCM. Never expose plaintext until authentication succeeds.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { open, readFile, mkdtemp, link, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";

const [, , operation, source, target, keyPath] = process.argv;
if (!keyPath || !["encrypt", "decrypt"].includes(operation)) throw new Error("Expected encrypt|decrypt source target key");
const raw = await readFile(keyPath, "utf8");
if (!/^[0-9a-f]{64}$/.test(raw)) throw new Error("Invalid recovery key");
const key = Buffer.from(raw, "hex");
const work = await mkdtemp(join(dirname(target), ".archive-"));
try {
  const temp = join(work, "data");
  const magic = Buffer.from("MLARCH01");
  const iv = randomBytes(12);
  const header = Buffer.concat([magic, iv]);
  if (operation === "encrypt") {
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(header);
    const out = createWriteStream(temp, { flags: "wx", mode: 0o600 });
    out.write(header);
    await pipeline(createReadStream(source), cipher, out, { end: false });
    out.end(cipher.getAuthTag());
    const { finished } = await import("node:stream/promises");
    await finished(out);
  } else {
    const input = await open(source, "r");
    try {
      const { size } = await input.stat();
      const tag = Buffer.alloc(16);
      if (size <= header.length + tag.length ||
          (await input.read(header, 0, header.length, 0)).bytesRead !== header.length ||
          !header.subarray(0, magic.length).equals(magic) ||
          (await input.read(tag, 0, tag.length, size - tag.length)).bytesRead !== tag.length) throw new Error("Invalid archive");
      const decipher = createDecipheriv("aes-256-gcm", key, header.subarray(magic.length));
      decipher.setAAD(header);
      decipher.setAuthTag(tag);
      await pipeline(input.createReadStream({ start: header.length, end: size - tag.length - 1, autoClose: false }),
        decipher, createWriteStream(temp, { flags: "wx", mode: 0o600 }));
    } finally { await input.close(); }
  }
  await link(temp, target);
} finally { await rm(work, { recursive: true, force: true }); }
