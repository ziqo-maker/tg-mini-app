// One message per day, rotating in order. Consecutive mornings never repeat.
// Messages are sent with parse_mode "HTML", so avoid raw <, > and & in the text.
export const DAILY_MESSAGES: string[] = [
  "💎 INVITE. EARN. REPEAT. 💎\n\n" +
    "Your friends get in on the action, and you get rewarded! 🤝\n\n" +
    "🎁 Per successful invite:\n" +
    "👟 100,000 WalkCoin Tokens\n" +
    "🎫 25 Raffle Tickets\n" +
    "💰 0.00500 USDT\n\n" +
    "Don’t let this opportunity slip away. 🎯 The bigger your network, the bigger your payout!\n\n" +
    "✨ Invite Your Friends & Earn",

  "MAXIMIZE YOUR WINNING CHANCES 🌟\n\n" +
    "Pick your favorite way to earn raffle tickets: \n\n" +
    "🎫 Buy with WalkCoin: 1 Ticket per 50,000 WalkCoin.\n" +
    "💎 Buy with TON: Get more tickets, faster!\n" +
    "📺 Video Tasks: Watch & earn in the Tasks section.\n" +
    "🤝 Referrals: 1 Friend = 25 Tickets (Best Value! ⭐️)\n\n" +
    "🏆 Keep Moving: Don't break your streak—stay active to win!\n\n" +
    "👉 Start Earning Now",

  "DONE WALKING? KEEP EARNING! 👟 \n\n" +
    "Take a load off your feet without stopping your progress! 🍀 You can now stack up rewards just by watching videos in the Tasks section.\n\n" +
    "📺 How to do it:\n\n" +
    "1️⃣ Go to the Tasks section.\n" +
    "2️⃣ Click the start button and watch the videos.\n" +
    '3️⃣ Collect your "WalkCoin & Tickets." 💰\n\n' +
    "✨ Why stop at walking? Make every minute count!\n\n" +
    "👉 Start Watching Now",

  "👟 MOVE TO WIN! 👟 \n\n" +
    "Your steps are your currency in WalkCoin! ⚡️ Convert your daily activity into raffle tickets and prepare for the big draw. 🏆\n\n" +
    "🎫 How it works:\n\n" +
    "1. Walk with your character! 🦹\n" +
    "2. Earn tickets every 2 hours. 📈\n" +
    "3. Increase your win probability! 🍀\n\n" +
    "✨ Start Walking & Winning ✨",

  "MISSION: MAXIMIZE YOUR LUCK! ⚡️\n\n" +
    "The raffle will end soon! 🎰 Are you ready to take home the prize?\n" +
    "Go to the WalkCoin now to:\n" +
    "✨ Complete tasks\n" +
    "✨ Earn raffle tickets 🎫 \n" +
    "✨ Move up the leaderboard\n\n" +
    "🍀 The more effort you put in, the better your chances!\n" +
    "Start Earning Tickets Now 💎\n",

  "💰 Simple Ways to Increase the Price of Your WalkCoin Tokens\n\n" +
    "🦹 Unlock Characters\n" +
    "New character = jump to higher price\n\n" +
    "🚀 Get your WalkCoin tokens to 500,000\n" +
    "For every 100,000 WalkCoin tokens you collect, you can receive a reward for it.\n\n" +
    "🫂 Invite your friends to WalkCoin\n" +
    "More friends = more rewards.\n\n" +
    "📲 Stay Active\n" +
    "Keep your streak going and watch your rewards grow.",

  "💥 Don't miss your chance to win! 💥\n\n" +
    "🎰 Participate in the raffle by obtaining tickets in various ways and give your luck 🤞 a try.\n\n" +
    "🎟️ Each ticket is a new chance to claim a prize.\n\n" +
    "👉 Get started now.",
];

/** Days since 1970-01-01 (UTC). Changes once per day. */
export function dayNumber(date = new Date()): number {
  return Math.floor(date.getTime() / 86_400_000);
}

/** Today's message: day 0 → message 1, day 1 → message 2, … then starts over. */
export function getDailyMessage(day = dayNumber()): string {
  return DAILY_MESSAGES[day % DAILY_MESSAGES.length];
}
