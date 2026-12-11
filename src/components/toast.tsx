"use client";

import { X } from "lucide-react";

export function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-[60] flex items-start gap-3 rounded-xl bg-foreground px-4 py-3 text-sm leading-6 text-background shadow-card sm:left-auto sm:w-[380px]"
    >
      <span className="mt-0.5 text-accent" aria-hidden="true">
        ✓
      </span>
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="grid size-6 shrink-0 place-items-center rounded-full bg-background/10 text-background hover:bg-background/20"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
