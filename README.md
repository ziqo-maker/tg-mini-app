# Morning Channels — Telegram Mini App

Users who open the mini-app are saved to `data/users.json`. Every morning the bot sends each of them a message that changes daily. Channel details live in MySQL via Prisma.

## Setup

```bash
npm install
cp .env.example .env        # fill in BOT_TOKEN, DATABASE_URL, MINI_APP_URL, CRON_SECRET
npx prisma db push          # creates the Channel table
npm run dev
```

In @BotFather: `/newapp` (or Bot Settings → Menu Button) and set the URL to your HTTPS deployment.

## How it works

- `POST /api/join` verifies Telegram's signed `initData`, then adds the user to `users.json` (no duplicates, atomic writes).
- `GET /api/cron/daily-message` (needs `Authorization: Bearer $CRON_SECRET`) builds the day's content once and sends it to every user. Users who blocked the bot are removed from the file.
- The message rotates by date: a greeting template, a tip, and an approved "channel of the day" from the database, so consecutive mornings always differ.
- `GET /api/channels` lists approved channels; `POST /api/channels` submits one for review (status `PENDING`).

## Scheduling the morning message

**VPS (recommended, because `users.json` is a file on disk):**

```bash
npm run build && pm2 start npm --name miniapp -- start
crontab -e
# 08:00 Vilnius time every day:
CRON_TZ=Europe/Vilnius
0 8 * * * curl -s -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain.com/api/cron/daily-message
```

**Vercel:** `vercel.json` already schedules the route (07:00 UTC). Vercel sends the `CRON_SECRET` header automatically. But Vercel's filesystem is not persistent, so `users.json` would be lost between deploys and requests; on Vercel, store users in the database instead.
