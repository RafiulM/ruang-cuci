import { WashingMachine } from "lucide-react";

export default function Loading() {
  return (
    <div
      className="grid min-h-svh place-items-center bg-background px-6"
      role="status"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <WashingMachine
            className="size-6 animate-pulse motion-reduce:animate-none"
            aria-hidden="true"
          />
        </span>
        <p className="text-sm text-muted-foreground">Menyiapkan data outlet…</p>
      </div>
    </div>
  );
}
