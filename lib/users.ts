import { promises as fs } from "fs";
import path from "path";
import { BlobNotFoundError, head, put } from "@vercel/blob";

/**
 * users.json is a plain list of Telegram IDs: [123456789, 987654321]
 *
 * - On Vercel (BLOB_READ_WRITE_TOKEN is set): the file lives in Vercel Blob,
 *   because Vercel's own disk is read-only (EROFS).
 * - Anywhere else (VPS, local dev): the file lives at data/users.json.
 */
const BLOB_PATH = "users.json";
export const USERS_FILE = process.env.USERS_FILE || path.join(process.cwd(), "data", "users.json");

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const storageLocation = () => (useBlob() ? `Vercel Blob: ${BLOB_PATH}` : USERS_FILE);

async function readRaw(): Promise<string> {
  if (useBlob()) {
    try {
      const { url } = await head(BLOB_PATH);
      // Query string skips the CDN cache so we always get the latest list.
      const res = await fetch(`${url}?v=${Date.now()}`, { cache: "no-store" });
      return res.ok ? await res.text() : "";
    } catch (err) {
      if (err instanceof BlobNotFoundError) return "";
      throw err;
    }
  }
  try {
    return await fs.readFile(USERS_FILE, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw err;
  }
}

async function writeRaw(json: string): Promise<void> {
  if (useBlob()) {
    await put(BLOB_PATH, json, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return;
  }
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
  const tmp = `${USERS_FILE}.tmp`;
  await fs.writeFile(tmp, json);
  await fs.rename(tmp, USERS_FILE);
}

// Serialises writes inside one server process so two joins can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(() => fn(), () => fn());
  queue = run.catch(() => undefined);
  return run;
}

export async function readUserIds(): Promise<number[]> {
  const raw = await readRaw();
  if (raw.trim() === "") return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${storageLocation()} is not valid JSON. Replace its contents with []`);
  }
  if (!Array.isArray(parsed)) return [];
  // Also accepts the old format ({ telegramId, ... }) and converts it to plain IDs.
  const ids = parsed.map((x) => (typeof x === "object" && x ? Number((x as { telegramId?: unknown }).telegramId) : Number(x)));
  return [...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))];
}

export function addUserId(id: number): Promise<{ added: boolean }> {
  return withLock(async () => {
    const ids = await readUserIds();
    if (ids.includes(id)) return { added: false };
    ids.push(id);
    await writeRaw(JSON.stringify(ids));
    return { added: true };
  });
}

export function removeUserIds(remove: number[]): Promise<void> {
  if (remove.length === 0) return Promise.resolve();
  return withLock(async () => {
    const drop = new Set(remove);
    await writeRaw(JSON.stringify((await readUserIds()).filter((id) => !drop.has(id))));
  });
}
