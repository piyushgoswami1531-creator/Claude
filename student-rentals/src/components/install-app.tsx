"use client";

import { DeviceMobileIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Android shows a button; iPhones need manual steps because Safari has no install prompt. */
export function InstallApp({ siteName }: { siteName: string }) {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const standalone = matchMedia("(display-mode: standalone)").matches || "standalone" in navigator && navigator.standalone === true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows this, after hydration
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!prompt && !ios) return null;

  return (
    <section aria-labelledby="install" className="wrap mt-20">
      <div className="flex flex-col gap-5 rounded-card bg-accent-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 id="install" className="text-2xl font-bold tracking-tight">Keep {siteName} on your phone</h2>
          <p className="mt-1.5 text-muted">
            {ios && !prompt
              ? "In Safari, tap Share, then choose Add to Home Screen."
              : "It opens like an app and takes almost no space."}
          </p>
        </div>
        {prompt && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              await prompt.prompt();
              await prompt.userChoice;
              setPrompt(null);
            }}
          >
            <DeviceMobileIcon size={20} aria-hidden /> Install app
          </button>
        )}
      </div>
    </section>
  );
}
