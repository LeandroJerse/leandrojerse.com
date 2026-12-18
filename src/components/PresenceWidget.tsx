import { useEffect, useState } from "react";
import { formatLocalTime } from "../lib/clock";

interface Props { city: string; timeZone: string; status: string; compact?: boolean }

export default function PresenceWidget({ city, timeZone, status, compact = false }: Props) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const time = now ? formatLocalTime(now, timeZone) : "--:--";

  if (compact) {
    return (
      <p className="font-mono text-[13px] text-muted">
        {city} · <time aria-label={`Hora local: ${time}`}>{time}</time> · <span aria-hidden="true" className="text-signal">●</span> {status}
      </p>
    );
  }

  return (
    <aside aria-label="Presença" className="rounded-[var(--radius-block)] border border-muted/30 bg-surface p-4">
      <p className="font-mono text-[13px] text-muted">{city}</p>
      <p className="font-display text-[42px] leading-none" style={{ fontStretch: "75%" }}>
        <time aria-label={`Hora local: ${time}`}>{time}</time>
      </p>
      <p className="mt-2 text-[15px]">
        <span aria-hidden="true" className="mr-1.5 inline-block size-2 rounded-full bg-signal motion-safe:animate-pulse" />
        {status}
      </p>
    </aside>
  );
}
