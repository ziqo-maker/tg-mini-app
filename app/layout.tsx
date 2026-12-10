import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Good Morning" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Plain blocking script: guarantees window.Telegram exists before React runs. */}
        <script src="https://telegram.org/js/telegram-web-app.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
