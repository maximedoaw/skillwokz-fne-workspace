"use client";

import { toast } from "react-toastify";

type NotificationKind = "success" | "error" | "info" | "warning";

export function notify(kind: NotificationKind, message: string) {
  if (kind === "warning") {
    toast.warn(message);
  } else {
    toast[kind](message);
  }

  const audio = new Audio("/effect/notification.mp3");
  audio.volume = 0.6;
  void audio.play().catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      return;
    }
    console.error("Unable to play the notification sound.", error);
  });
}
