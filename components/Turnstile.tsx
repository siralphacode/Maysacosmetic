import React, { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}
export default function Turnstile({
  onToken,
  resetKey = 0,
}: {
  onToken: (s: string) => void;
  resetKey?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  const [size, setSize] = useState("flexible");
  callback.current = onToken;
  useEffect(() => {
    const update = () =>
      setSize((el.current?.clientWidth || 300) < 300 ? "compact" : "flexible");
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    if (el.current) observer.observe(el.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let gone = false,
      widget: string | undefined;
    const run = async () => {
      const config = await api("/auth/config");
      if (!config.turnstileSiteKey) {
        if (config.environment === "production") callback.current("");
        return;
      }
      if (!window.turnstile)
        await new Promise<void>((resolve, reject) => {
          const existing = document.getElementById("maysa-turnstile");
          if (existing) {
            const timer = setInterval(() => {
              if (window.turnstile) {
                clearInterval(timer);
                resolve();
              }
            }, 100);
            setTimeout(() => {
              clearInterval(timer);
              reject(new Error("Challenge unavailable"));
            }, 10000);
            return;
          }
          const script = document.createElement("script");
          script.id = "maysa-turnstile";
          script.src =
            "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Challenge unavailable"));
          document.head.append(script);
        });
      if (!gone && el.current && window.turnstile)
        widget = window.turnstile.render(el.current, {
          sitekey: config.turnstileSiteKey,
          theme: "dark",
          size,
          language: "en",
          callback: (t: string) => callback.current(t),
          "expired-callback": () => callback.current(""),
          "error-callback": () => callback.current(""),
        });
    };
    void run().catch(() => callback.current(""));
    return () => {
      gone = true;
      callback.current("");
      if (widget) window.turnstile?.remove(widget);
    };
  }, [resetKey, size]);
  return (
    <div className="turnstile-field">
      <div ref={el} aria-label="Security challenge" />
    </div>
  );
}
