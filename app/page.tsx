"use client";

import { useEffect, useState } from "react";

type JoinState = "loading" | "joined" | "outside-telegram" | "error";

export default function Home() {
  const [state, setState] = useState<JoinState>("loading");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [canMessage, setCanMessage] = useState<boolean | null>(null);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    
    tg.ready();
    tg.expand();
    // Stops the app from closing when the user scrolls down (Bot API 7.7+).
    if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes();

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
      <h1>{name ? `Hi ${name}, see you tomorrow morning` : "Good Morning"}</h1>
      <p className="hint">Every morning the bot sends you a new message.</p>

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
    </main>
  );
}
