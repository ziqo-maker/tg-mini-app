import { prisma } from "./prisma";
import { escapeHtml } from "./telegram";

// One template per day; the list rotates, so two mornings in a row never repeat.
const TEMPLATES: ((name: string) => string)[] = [
  (n) => `☀️ Good morning, ${n}! A fresh day and a fresh channel to explore.`,
  (n) => `🌅 Rise and shine, ${n}. Here's today's pick to start your morning.`,
  (n) => `☕ Morning, ${n}! Grab a coffee and check out today's featured channel.`,
  (n) => `🚀 New day, ${n}. Open the app to see what's new today.`,
  (n) => `🌤 Hello ${n}! Today's highlight is waiting for you.`,
  (n) => `🎯 Good morning, ${n}. One quick tap and you're up to date.`,
  (n) => `🌻 Happy morning, ${n}! Here's something new for your feed.`,
];

const TIPS = [
  "Tip: invite a friend and explore channels together.",
  "Tip: turn on notifications for channels you like so you don't miss posts.",
  "Tip: channel owners can submit their channel right from the app.",
  "Tip: new channels are approved every week, so check back often.",
  "Tip: pin the bot chat so the app is always one tap away.",
];

/** Days since 1970-01-01 (UTC). Changes once per day. */
export function dayNumber(date = new Date()): number {
  return Math.floor(date.getTime() / 86_400_000);
}

export type DailyContent = {
  day: number;
  template: (name: string) => string;
  tip: string;
  channel: { title: string; username: string | null } | null;
};

/** Built once per morning run, then personalised per user. */
export async function getDailyContent(day = dayNumber()): Promise<DailyContent> {
  const channels = await prisma.channel.findMany({
    where: { status: "APPROVED" },
    orderBy: { id: "asc" },
    select: { title: true, username: true },
  });

  return {
    day,
    template: TEMPLATES[day % TEMPLATES.length],
    tip: TIPS[day % TIPS.length],
    channel: channels.length ? channels[day % channels.length] : null,
  };
}

export function renderMessage(content: DailyContent, firstName: string): string {
  const lines = [content.template(`<b>${escapeHtml(firstName)}</b>`)];

  if (content.channel) {
    const { title, username } = content.channel;
    const name = escapeHtml(title);
    lines.push("", `📢 Channel of the day: ${username ? `<a href="https://t.me/${username}">${name}</a>` : name}`);
  }

  lines.push("", `<i>${escapeHtml(content.tip)}</i>`);
  return lines.join("\n");
}
