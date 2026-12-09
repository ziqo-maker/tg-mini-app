import { promises as fs } from "fs";
import path from "path";

export type StoredUser = {
  telegramId: number;
  firstName: string;
  username?: string;
  joinedAt: string;
};

const USERS_FILE = process.env.USERS_FILE || path.join(process.cwd(), "data", "users.json");

// Serialises writes inside this process so two joins at once can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(() => fn(), () => fn());
  queue = run.catch(() => undefined);
  return run;
}

export async function readUsers(): Promise<StoredUser[]> {
  try {
    return JSON.parse(await fs.readFile(USERS_FILE, "utf8")) as StoredUser[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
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
