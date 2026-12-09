import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateInitData } from "@/lib/telegram";

export const runtime = "nodejs";

// List approved channels for the mini-app.
export async function GET() {
  const channels = await prisma.channel.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
  });
  // BigInt can't go through JSON.stringify, so send ids as strings.
  return NextResponse.json(
    channels.map((c) => ({ ...c, chatId: c.chatId.toString(), ownerTelegramId: c.ownerTelegramId.toString() })),
  );
}

// Submit a channel for review.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    initData?: string;
    chatId?: string;
    title?: string;
    username?: string;
    imageUrl?: string;
  };
  const tgUser = validateInitData(body.initData ?? "");
  if (!tgUser) return NextResponse.json({ error: "Invalid Telegram data." }, { status: 401 });
  if (!body.chatId || !/^-?\d+$/.test(body.chatId) || !body.title?.trim()) {
    return NextResponse.json({ error: "chatId (number) and title are required." }, { status: 400 });
  }

  const channel = await prisma.channel.upsert({
    where: { chatId: BigInt(body.chatId) },
    update: { title: body.title.trim(), username: body.username?.replace(/^@/, "") || null, imageUrl: body.imageUrl || null },
    create: {
      chatId: BigInt(body.chatId),
      title: body.title.trim(),
      username: body.username?.replace(/^@/, "") || null,
      imageUrl: body.imageUrl || null,
      ownerTelegramId: BigInt(tgUser.id),
    },
  });

  return NextResponse.json({ ok: true, id: channel.id, status: channel.status });
}
