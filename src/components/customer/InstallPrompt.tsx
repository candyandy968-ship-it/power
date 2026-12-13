import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";

const KEY = "pindi-install-dismissed";
const DISMISSAL_MS = 24 * 60 * 60 * 1000;

type InstallEvent = Event & { prompt: () => Promise<unknown> };

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);

  useEffect(() => {
    function offerInstall(event: Event) {
      if (!("prompt" in event) || typeof event.prompt !== "function") return;

      try {
        const dismissedAt = Number(window.localStorage.getItem(KEY));
        if (dismissedAt > 0 && Date.now() - dismissedAt < DISMISSAL_MS) return;
      } catch {
        // The native prompt is available even when preference storage is blocked.
      }

      event.preventDefault();
      setDeferred(event as InstallEvent);
    }
    const clearPrompt = () => setDeferred(null);

    window.addEventListener("beforeinstallprompt", offerInstall);
    window.addEventListener("appinstalled", clearPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", offerInstall);
      window.removeEventListener("appinstalled", clearPrompt);
    };
  }, []);

  function dismiss() {
    setDeferred(null);
    try {
      window.localStorage.setItem(KEY, String(Date.now()));
    } catch {
      // The current prompt is still dismissed when preference storage is blocked.
    }
  }

  async function install() {
    if (!deferred) return;

    dismiss();
    try {
      await deferred.prompt();
    } catch {
      toast.error("The browser’s install prompt is unavailable.");
    }
  }

  if (!deferred) return null;

  return (
    <aside
      aria-labelledby="install-prompt-title"
      className="glass-strong fixed inset-x-3 bottom-24 z-50 rounded-3xl p-4 shadow-lift sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-90"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install prompt"
        className="absolute top-3 right-3 grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
      >
        <X className="size-4" />
      </button>
      <Logo compact />
      <h3
        id="install-prompt-title"
        className="font-display mt-3 text-base font-bold"
      >
        Install PINDI CRUST
      </h3>
      <div className="mt-4 flex gap-2">
        <Button size="sm" variant="hero" className="flex-1" onClick={install}>
          <Download /> Install App
        </Button>
        <Button size="sm" variant="ghost" onClick={dismiss}>
          Not now
        </Button>
      </div>
    </aside>
  );
}
