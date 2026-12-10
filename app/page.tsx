"use client";

import { useEffect, useState } from "react";

type JoinState = "loading" | "joined" | "outside-telegram" | "error";

export default function Home() {
  const [state, setState] = useState<JoinState>("loading");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [canMessage, setCanMessage] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
 allowMessages()
    // The Telegram script can finish loading slightly after React mounts, so wait up to 3s for it.
    async function waitForTelegram() {
      for (let i = 0; i < 30; i++) {
        const tg = window.Telegram?.WebApp;
        if (tg?.initData) return tg;
        await new Promise((r) => setTimeout(r, 100));
      }
      return null;
    }

    (async () => {
      const tg = await waitForTelegram();
      if (cancelled) return;
      if (!tg) {
        setState("outside-telegram");
        return;
      }
      tg.ready();
      tg.expand();
      // Stops the app from closing when the user scrolls down (Bot API 7.7+).
      if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes();

      try {
        const res = await fetch("/api/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData: tg.initData }),
        });
        const text = await res.text();
        let data: { error?: string; firstName?: string } = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          // Not JSON (e.g. an HTML error page from a proxy); fall through to the status check.
        }
        if (!res.ok) throw new Error(data.error ?? `Couldn't join (HTTP ${res.status}). Check the server logs.`);
        if (!data.firstName) throw new Error("Unexpected empty reply from the server.");
        if (cancelled) return;
        setName(data.firstName);
        setState("joined");
      } catch (e) {
        if (cancelled) return;
        setError((e as Error).message);
        setState("error");
      }
    })();

    return () => {
      cancelled = true;
    };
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
