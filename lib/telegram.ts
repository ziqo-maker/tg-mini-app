import crypto from "crypto";

export type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

function botToken(): string {
  return (process.env.BOT_TOKEN ?? "").trim();
}

function hmacHex(secret: Buffer, data: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

/**
 * Verifies Telegram.WebApp.initData so nobody can register a fake Telegram id.
 * Returns the user, or a reason it failed (logged on the server for debugging).
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function validateInitData(
  initData: string,
  maxAgeSeconds = 24 * 60 * 60,
): { user: TelegramUser } | { error: string } {
  const token = botToken();
  if (!token) return { error: "BOT_TOKEN is not set on the server" };
  if (!initData) return { error: "initData is empty (app not opened from Telegram, or opened from a reply-keyboard button)" };

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { error: "initData has no hash" };
  params.delete("hash");

  const build = (p: URLSearchParams) =>
    [...p.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData").update(token).digest();

  // Newer clients add a "signature" field. Check with it included (per the docs)
  // and, as a fallback, without it, so both client versions validate.
  let valid = safeEqualHex(hmacHex(secretKey, build(params)), hash);
  if (!valid && params.has("signature")) {
    const withoutSignature = new URLSearchParams(params);
    withoutSignature.delete("signature");
    valid = safeEqualHex(hmacHex(secretKey, build(withoutSignature)), hash);
  }
  if (!valid) return { error: "hash mismatch: BOT_TOKEN doesn't belong to the bot that opened the app" };

  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSeconds) return { error: "initData expired; reopen the app" };

  const userJson = params.get("user");
  if (!userJson) return { error: "initData has no user" };
  return { user: JSON.parse(userJson) as TelegramUser };
}

type TelegramResult = {
  ok: boolean;
  error_code?: number;
  description?: string;
  parameters?: { retry_after?: number };
};

export async function sendMessage(chatId: number, text: string, replyMarkup?: unknown): Promise<TelegramResult> {
  const res = await fetch(`https://api.telegram.org/bot${botToken()}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      reply_markup: replyMarkup,
    }),
  });
  const body = await res.text();
  try {
    return JSON.parse(body) as TelegramResult;
  } catch {
    return { ok: false, error_code: res.status, description: body.slice(0, 200) || res.statusText };
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
