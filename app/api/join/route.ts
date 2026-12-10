import { NextResponse } from "next/server";
import { validateInitData } from "@/lib/telegram";
import { addUserId, storageLocation } from "@/lib/users";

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

    const { added } = await addUserId(tgUser.id);
    console.log(`[join] ${tgUser.id} ${added ? "added to" : "already in"} ${storageLocation()}`);
    return NextResponse.json({ ok: true, added, firstName: tgUser.first_name });
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    console.error(`[join] failed (${storageLocation()}):`, e);
    const hint = e.code === "EROFS" ? " The server disk is read-only: set BLOB_READ_WRITE_TOKEN (see README)." : "";
    return NextResponse.json({ error: `Server error: ${e.code ?? e.message}.${hint}` }, { status: 500 });
  }
}
