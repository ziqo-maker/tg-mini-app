# Good Morning — Telegram Mini App

Users who open the mini-app are saved to `data/users.json`. Every morning the bot sends each of them a message that changes daily.

## Setup

```bash
npm install
cp .env.example .env        # fill in BOT_TOKEN, MINI_APP_URL, CRON_SECRET
npm run dev
```

In @BotFather: `/newapp` (or Bot Settings → Menu Button) and set the URL to your HTTPS deployment.

## How it works

- `POST /api/join` verifies Telegram's signed `initData`, then adds the user to `users.json` (no duplicates, atomic writes).
- `GET /api/cron/daily-message` (needs `Authorization: Bearer $CRON_SECRET`) sends every user today's message. Users who blocked the bot are removed from the file.
- `lib/dailyMessage.ts` holds the 7 WalkCoin messages. One is sent per day, in order, then the cycle starts again. Add or edit messages in that list.

## Scheduling the morning message

**VPS (recommended, because `users.json` is a file on disk):**

```bash
npm run build && pm2 start npm --name miniapp -- start
crontab -e
# 08:00 Vilnius time every day:
CRON_TZ=Europe/Vilnius
0 8 * * * curl -s -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain.com/api/cron/daily-message
```

**Vercel:** `vercel.json` already schedules the route (07:00 UTC), but Vercel's filesystem isn't persistent, so `users.json` would be lost. Use a VPS for this setup.
