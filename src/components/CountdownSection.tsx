import { useEffect, useState } from "react";
import { CalendarPlus, ExternalLink } from "lucide-react";
import {
  EVENT,
  downloadCalendarIcs,
  getGoogleCalendarUrl,
} from "../config/event";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
}

function computeTimeLeft(): TimeLeft {
  const target = new Date(EVENT.startIso).getTime();
  const now = Date.now();
  const diff = target - now;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, started: false };
}

export function CountdownSection() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => computeTimeLeft());

  useEffect(() => {
    const id = window.setInterval(() => setTimeLeft(computeTimeLeft()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section
      id="countdown"
      aria-label="Countdown to the celebration"
      className="relative py-20 px-4 max-w-4xl mx-auto"
    >
      <p className="font-ui text-xs tracking-[0.22em] uppercase text-[#d8b978]/90 mb-3">
        Counting down to {EVENT.dateLabel} · {EVENT.timeLabel} IST
      </p>

      {timeLeft.started ? (
        <h2 className="font-display text-[clamp(2.2rem,8vw,4rem)] text-[#f5ecda] leading-tight">
          The celebration has begun!
        </h2>
      ) : (
        <div className="grid grid-cols-4 gap-3 sm:gap-6 max-w-2xl mx-auto border-y border-[#d8b978]/35 py-8 my-4">
          {[
            { value: String(timeLeft.days), label: "Days" },
            { value: pad(timeLeft.hours), label: "Hours" },
            { value: pad(timeLeft.minutes), label: "Minutes" },
            { value: pad(timeLeft.seconds), label: "Seconds" },
          ].map((unit) => (
            <div key={unit.label} className="flex flex-col items-center">
              <span className="font-display text-[clamp(2.4rem,9vw,4.5rem)] leading-none text-[#f5ecda] tabular-nums">
                {unit.value}
              </span>
              <span className="font-ui text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#d8b978] mt-2">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
        <button
          type="button"
          onClick={downloadCalendarIcs}
          className="inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-6 py-2.5 font-ui text-sm font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
        >
          <CalendarPlus className="w-4 h-4 shrink-0" />
          Add to Calendar
        </button>
        <a
          href={getGoogleCalendarUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#d8b978]/55 text-[#f5ecda] px-6 py-2.5 font-ui text-sm hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          Google Calendar
        </a>
      </div>
    </section>
  );
}
