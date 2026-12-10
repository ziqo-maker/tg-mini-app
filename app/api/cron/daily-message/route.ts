import { NextResponse } from "next/server";
import { dayNumber, getDailyMessage } from "@/lib/dailyMessage";
import { sendMessage } from "@/lib/telegram";
import { readUsers, removeUsers } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const day = dayNumber();
    const text = getDailyMessage(day);
    const users = await readUsers();
    const keyboard = process.env.MINI_APP_URL
      ? { inline_keyboard: [[{ text: "Open WalkCoin", web_app: { url: process.env.MINI_APP_URL } }]] }
      : undefined;

    let sent = 0;
    const failed: number[] = [];
    const unreachable: number[] = [];

    for (const user of users) {
      let result = await sendMessage(user.telegramId, text, keyboard);

      if (!result.ok && result.error_code === 429) {
        await sleep((result.parameters?.retry_after ?? 1) * 1000);
        result = await sendMessage(user.telegramId, text, keyboard);
      }

      if (result.ok) sent++;
      else if (result.error_code === 403) unreachable.push(user.telegramId); // blocked the bot or never allowed messages
      else failed.push(user.telegramId);

      await sleep(40); // stays under Telegram's ~30 messages/second limit
    }

    await removeUsers(unreachable);

    return NextResponse.json({ day, total: users.length, sent, removed: unreachable.length, failed });
  } catch (err) {
    console.error("[daily-message] failed:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
