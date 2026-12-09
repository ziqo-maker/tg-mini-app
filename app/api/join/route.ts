import { NextResponse } from "next/server";
import { validateInitData } from "@/lib/telegram";
import { addUser } from "@/lib/users";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { initData } = (await req.json().catch(() => ({}))) as { initData?: string };
  const tgUser = validateInitData(initData ?? "");
  if (!tgUser) return NextResponse.json({ error: "Invalid Telegram data. Reopen the app from the bot." }, { status: 401 });

  const { added } = await addUser({
    telegramId: tgUser.id,
    firstName: tgUser.first_name,
    username: tgUser.username,
    joinedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, added, firstName: tgUser.first_name });
}
