import React, { useEffect, useState } from "react";
export default function PwaInstall() {
  const [event, setEvent] = useState<any>(null),
    [installed, setInstalled] = useState(false),
    [ios, setIos] = useState(false),
    [update, setUpdate] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const checkInstalled = () =>
      setInstalled(
        standalone.matches ||
          Boolean(
            (navigator as Navigator & { standalone?: boolean }).standalone,
          ),
      );
    checkInstalled();
    const appInstalled = () => {
      setInstalled(true);
      setEvent(null);
    };
    standalone.addEventListener("change", checkInstalled);
    window.addEventListener("appinstalled", appInstalled);
    const before = (e: Event) => {
      e.preventDefault();
      setEvent(e);
    };
    window.addEventListener("beforeinstallprompt", before);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          const check = () => {
            if (reg.waiting) setUpdate(reg.waiting);
          };
          check();
          reg.addEventListener("updatefound", () =>
            reg.installing?.addEventListener("statechange", check),
          );
        })
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", appInstalled);
      standalone.removeEventListener("change", checkInstalled);
    };
  }, []);
  return (
    <div className="fixed bottom-3 left-3 z-[160] flex flex-col gap-2 max-w-xs text-xs">
      {!installed &&
        (event ? (
          <button
            className="rounded-full border border-white/20 bg-[#101012] text-white px-5 py-3"
            onClick={async () => {
              await event.prompt();
              await event.userChoice;
              setEvent(null);
            }}
          >
            Install MAYSA
          </button>
        ) : (
          <button
            className="rounded-full border border-white/20 bg-[#101012] text-white px-5 py-3"
            onClick={() => setIos(!ios)}
          >
            Install app
          </button>
        ))}
      {ios && (
        <p className="bg-[#101012] border border-white/20 text-white rounded-xl p-4">
          iPhone/iPad: open in Safari, tap Share, then Add to Home Screen.
          Android and desktop: use your browser's Install app option when
          available.
        </p>
      )}
      {update && (
        <button
          className="rounded-full bg-white text-black px-5 py-3"
          onClick={() => {
            update.postMessage({ type: "SKIP_WAITING" });
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => location.reload(),
              { once: true },
            );
          }}
        >
          Update MAYSA
        </button>
      )}
    </div>
  );
}
