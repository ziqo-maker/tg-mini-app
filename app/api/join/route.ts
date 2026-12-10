import { NextResponse } from "next/server";
import { validateInitData } from "@/lib/telegram";
import { addUser, USERS_FILE } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { initData } = (await req.json().catch(() => ({}))) as { initData?: string };

    const result = validateInitData(initData ?? "");
    if ("error" in result) {
      console.warn(`[join] rejected: ${result.error}`);
      return NextResponse.json({ error: `Couldn't verify Telegram data: ${result.error}` }, { status: 401 });
    }
    const tgUser = result.user;

    const { added } = await addUser({
      telegramId: tgUser.id,
      firstName: tgUser.first_name,
      username: tgUser.username,
      joinedAt: new Date().toISOString(),
    });
    console.log(`[join] ${tgUser.id} ${added ? "added to" : "already in"} ${USERS_FILE}`);
    return NextResponse.json({ ok: true, added, firstName: tgUser.first_name });
  } catch (err) {
    // e.g. EACCES (no write permission), EROFS (read-only disk) or a broken users.json
    const e = err as NodeJS.ErrnoException;
    console.error(`[join] failed (${USERS_FILE}):`, e);
    return NextResponse.json({ error: `Server error: ${e.code ?? e.message}` }, { status: 500 });
  }
}
