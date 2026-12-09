"use client";

import { useEffect, useState } from "react";

type Channel = { id: number; title: string; username: string | null; imageUrl: string | null };
type JoinState = "loading" | "joined" | "outside-telegram" | "error";

export default function Home() {
  const [state, setState] = useState<JoinState>("loading");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [canMessage, setCanMessage] = useState<boolean | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    fetch("/api/channels").then((r) => r.json()).then(setChannels).catch(() => {});

    if (!tg?.initData) {
      setState("outside-telegram");
      return;
    }
    tg.ready();
    tg.expand();

    fetch("/api/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: tg.initData }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Couldn't join.");
        setName(data.firstName);
        setState("joined");
      })
      .catch((e: Error) => {
        setError(e.message);
        setState("error");
      });
  }, []);

  function allowMessages() {
    window.Telegram?.WebApp.requestWriteAccess((granted) => setCanMessage(granted));
  }

  return (
    <main>
      <h1>{name ? `Hi ${name}, see you tomorrow morning` : "Morning Channels"}</h1>
      <p className="hint">Every morning you get a new message with a channel worth checking out.</p>

      <div className="status" aria-live="polite">
        {state === "loading" && <p>Joining…</p>}
        {state === "outside-telegram" && <p>Open this app from the Telegram bot to join.</p>}
        {state === "error" && <p className="error">{error}</p>}
        {state === "joined" && (
          <>
            <p>You’re on the list. Your first message arrives tomorrow morning.</p>
            {canMessage === true ? (
              <p className="hint">Messages are on.</p>
            ) : (
              <>
                <button onClick={allowMessages}>Allow morning messages</button>
                {canMessage === false && (
                  <p className="hint" style={{ marginTop: "0.75rem" }}>
                    Without this the bot can’t write to you. Tap the button again any time.
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>

      <h2>Approved channels</h2>
      {channels.length === 0 ? (
        <p className="hint">No channels yet. Submitted channels appear here once approved.</p>
      ) : (
        <ul>
          {channels.map((c) => (
            <li key={c.id}>
              {c.imageUrl ? <img src={c.imageUrl} alt="" /> : <span className="avatar" />}
              {c.username ? <a href={`https://t.me/${c.username}`}>{c.title}</a> : <span>{c.title}</span>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
