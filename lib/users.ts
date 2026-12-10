import { promises as fs } from "fs";
import path from "path";

export type StoredUser = {
  telegramId: number;
  firstName: string;
  username?: string;
  joinedAt: string;
};

export const USERS_FILE = process.env.USERS_FILE || path.join(process.cwd(), "data", "users.json");

// Serialises writes inside this process so two joins at once can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(() => fn(), () => fn());
  queue = run.catch(() => undefined);
  return run;
}

export async function readUsers(): Promise<StoredUser[]> {
  let raw: string;
  try {
    raw = await fs.readFile(USERS_FILE, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }

  // An empty file (e.g. created by hand) means "no users yet", not an error.
  if (raw.trim() === "") return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    throw new Error(`${USERS_FILE} is not valid JSON. Fix it or replace its contents with []`);
  }
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
  const tmp = `${USERS_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(users, null, 2));
  await fs.rename(tmp, USERS_FILE); // atomic replace: never leaves a half-written file
}

export function addUser(user: StoredUser): Promise<{ added: boolean }> {
  return withLock(async () => {
    const users = await readUsers();
    if (users.some((u) => u.telegramId === user.telegramId)) return { added: false };
    users.push(user);
    await writeUsers(users);
    return { added: true };
  });
}

export function removeUsers(ids: number[]): Promise<void> {
  if (ids.length === 0) return Promise.resolve();
  return withLock(async () => {
    const drop = new Set(ids);
    await writeUsers((await readUsers()).filter((u) => !drop.has(u.telegramId)));
  });
}
