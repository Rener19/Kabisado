"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getClientOnlineSnapshot(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

/**
 * Registers the PWA service worker in production and displays a non-blocking
 * offline status banner when the browser loses network connectivity.
 */
export function OfflineBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getClientOnlineSnapshot,
    getServerOnlineSnapshot
  );

  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration failures in restricted browser contexts.
      });
    }
  }, []);

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full border-b border-amber-300/70 bg-amber-50 px-4 py-2 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/80 dark:text-amber-100"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-xs font-medium sm:text-sm">
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Offline mode — saved SM-2 flashcards and past quizzes remain available for review; new AI chat requires a connection.
        </span>
      </div>
    </div>
  );
}
