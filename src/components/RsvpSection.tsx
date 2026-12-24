import { useEffect, useRef, useState } from "react";
import { Download, Send, Edit3, Check } from "lucide-react";
import {
  ARTWORK,
  EVENT,
  generateTicketId,
  getWhatsAppRsvpUrl,
  type Personalization,
} from "../config/event";
import { soundEngine } from "../utils/audio";
import { downloadTicketPng } from "../utils/ticketCanvas";
import { triggerBurst } from "./ParticleCanvas";

interface RsvpSectionProps {
  personalization: Personalization;
  resetSignal: number;
}

type RsvpStep = "idle" | "form" | "ticket";

export function RsvpSection({ personalization, resetSignal }: RsvpSectionProps) {
  const [step, setStep] = useState<RsvpStep>("idle");
  const [name, setName] = useState(personalization.guest);
  const [guests, setGuests] = useState(personalization.seats || "2");
  const [dietary, setDietary] = useState("No preference");
  const [songRequest, setSongRequest] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const ticketRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(personalization.guest);
    setGuests(personalization.seats || "2");
  }, [personalization.guest, personalization.seats]);

  useEffect(() => {
    if (resetSignal > 0) {
      setStep("idle");
      setError("");
      setDownloaded(false);
      setDietary("No preference");
      setSongRequest("");
    }
  }, [resetSignal]);

  const ticketId = generateTicketId(name);
  const whatsappUrl = getWhatsAppRsvpUrl(
    name,
    guests,
    message,
    dietary,
    songRequest
  );

  const handleOpenForm = (e: React.MouseEvent<HTMLButtonElement>) => {
    setStep("form");
    setError("");
    soundEngine.playRsvpOpen();
    const r = e.currentTarget.getBoundingClientRect();
    triggerBurst({
      x: r.left + r.width / 2,
      y: r.top,
      count: 130,
      color: "#d8b978",
      gravity: 0.12,
      speed: 8,
    });
  };

  const handleConfirmRsvp = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const trimmed = name.trim();
    if (!trimmed) {
      e.preventDefault();
      setError("Please add your name to send the RSVP.");
      nameInputRef.current?.focus();
      return;
    }
    setError("");
    setDownloaded(false);
    soundEngine.playTicketReady();
    triggerBurst({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      count: 120,
      color: "#f4dda4",
      gravity: 0.1,
      speed: 7.5,
    });
    window.setTimeout(() => {
      setStep("ticket");
      window.setTimeout(() => {
        ticketRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);
    }, 350);
  };

  const handleDownloadTicket = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadTicketPng({
        guestName: name.trim() || "Honoured Guest",
        guestsCount: guests,
        ticketId,
        note: message.trim() || undefined,
      });
      setDownloaded(true);
      soundEngine.chime(660, 1.2, 0.05);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section id="rsvp" className="max-w-[640px] mx-auto px-4 py-16">
      <h2 className="font-display text-[clamp(2.5rem,9vw,4.3rem)] text-[#d8b978] leading-tight mb-5">
        Will you join us?
      </h2>

      {step === "idle" && (
        <button
          type="button"
          onClick={handleOpenForm}
          className="rounded-full bg-[#d8b978] text-[#120307] px-9 py-3.5 font-ui text-sm font-medium tracking-[0.14em] uppercase hover:bg-[#f4dda4] transition-colors cursor-pointer shadow-[0_12px_32px_rgba(216,185,120,0.22)]"
        >
          I’m in
        </button>
      )}

      {step === "form" && (
        <div className="card-reveal mt-6 parchment-sheet rounded-2xl p-6 sm:p-8 border-t-[6px] border-[#d8b978] text-left shadow-[0_28px_60px_rgba(0,0,0,0.65)]">
          <div className="text-center mb-5">
            <p className="font-display text-3xl text-[#2a0710]">
              Your invitation pass
            </p>
            <p className="font-serif-editorial text-lg text-[#5a3a30]">
              {EVENT.brand} · {EVENT.dateLabel} · {EVENT.timeLabel}
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="font-ui text-xs tracking-[0.14em] uppercase text-[#6e4f12]">
                Your name
              </span>
              <input
                ref={nameInputRef}
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError("");
                }}
                placeholder="e.g. Sharma Family"
                className="mt-1.5 w-full rounded-lg border border-[#9c7a3f]/65 bg-white px-3.5 py-2.5 font-serif-editorial text-xl text-[#2a0710] focus:outline-none focus:ring-2 focus:ring-[#4a0c1c]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="font-ui text-xs tracking-[0.14em] uppercase text-[#6e4f12]">
                  Number of guests
                </span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#9c7a3f]/65 bg-white px-3.5 py-2.5 font-serif-editorial text-xl text-[#2a0710] focus:outline-none focus:ring-2 focus:ring-[#4a0c1c]"
                >
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5</option>
                  <option value="6 or more">6 or more</option>
                </select>
              </label>

              <label className="block">
                <span className="font-ui text-xs tracking-[0.14em] uppercase text-[#6e4f12]">
                  Dietary preference (optional)
                </span>
                <select
                  value={dietary}
                  onChange={(e) => setDietary(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#9c7a3f]/65 bg-white px-3.5 py-2.5 font-serif-editorial text-xl text-[#2a0710] focus:outline-none focus:ring-2 focus:ring-[#4a0c1c]"
                >
                  <option value="No preference">No preference</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Jain">Jain</option>
                  <option value="Eggetarian">Eggetarian</option>
                  <option value="Other (noted below)">Other (noted below)</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="font-ui text-xs tracking-[0.14em] uppercase text-[#6e4f12]">
                Song request (optional)
              </span>
              <input
                type="text"
                value={songRequest}
                onChange={(e) => setSongRequest(e.target.value)}
                placeholder="A favourite track for the evening"
                className="mt-1.5 w-full rounded-lg border border-[#9c7a3f]/65 bg-white px-3.5 py-2.5 font-serif-editorial text-xl text-[#2a0710] focus:outline-none focus:ring-2 focus:ring-[#4a0c1c]"
              />
            </label>

            <label className="block">
              <span className="font-ui text-xs tracking-[0.14em] uppercase text-[#6e4f12]">
                Message (optional)
              </span>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="We can’t wait to celebrate together"
                className="mt-1.5 w-full rounded-lg border border-[#9c7a3f]/65 bg-white px-3.5 py-2.5 font-serif-editorial text-xl text-[#2a0710] focus:outline-none focus:ring-2 focus:ring-[#4a0c1c]"
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="font-ui text-xs text-[#8f162c] mt-3">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleConfirmRsvp}
              className="inline-flex items-center gap-2 rounded-full bg-[#4a0c1c] text-[#f5ecda] px-7 py-3 font-ui text-sm font-medium hover:bg-[#641227] transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4 shrink-0" />
              Send RSVP on WhatsApp
            </a>
          </div>
        </div>
      )}

      {step === "ticket" && (
        <div ref={ticketRef} role="status" className="card-reveal mt-8">
          <div className="max-w-md mx-auto shadow-[0_32px_68px_rgba(0,0,0,0.75)] rounded-2xl overflow-hidden">
            {/* Upper Ticket Stub */}
            <div className="parchment-sheet px-7 pt-8 pb-7 relative">
              <img
                src={ARTWORK.crest}
                alt=""
                aria-hidden="true"
                className="w-20 h-20 mx-auto object-contain mix-blend-multiply opacity-90 mb-2"
              />
              <p className="font-ui text-[11px] tracking-[0.22em] uppercase text-[#6e4f12]">
                Entry Ticket · New Year’s Eve
              </p>
              <strong className="block font-display text-4xl text-[#2a0710] mt-1 tracking-wide">
                PADHARO SA
              </strong>

              <div className="mt-5 pt-4 border-t border-[#b8964f]/45">
                <p className="font-ui text-[10px] tracking-[0.22em] uppercase text-[#6e4f12]">
                  Reserved for
                </p>
                <strong className="block font-serif-editorial text-3xl font-semibold text-[#4a0c1c] mt-0.5 break-words">
                  {name.trim() || "Honoured Guest"}
                </strong>
                <p className="font-serif-editorial text-xl text-[#2a0710] mt-1">
                  {guests === "1" ? "Admit 1 Guest" : `Admit ${guests} Guests`}
                </p>
              </div>
            </div>

            {/* Perforated Tear Line + Lower Stub */}
            <div className="parchment-sheet ticket-notch-row px-7 py-6">
              <p className="font-serif-editorial text-lg text-[#2a0710] leading-relaxed">
                {EVENT.weekday}, {EVENT.dateLabel}, {EVENT.timeLabel}
                <br />
                {EVENT.venue}, {EVENT.city}
                <br />
                Dress code: {EVENT.dress}
              </p>
              <p className="font-ui text-xs tracking-[0.2em] uppercase text-[#6e4f12] mt-4 tabular-nums">
                Pass ID · {ticketId}
              </p>
            </div>
          </div>

          <p className="font-serif-editorial italic text-lg text-[#f5ecda]/85 mt-5 max-w-md mx-auto">
            Press send in WhatsApp to confirm, then save your personal ticket pass below.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
            <button
              type="button"
              onClick={handleDownloadTicket}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-7 py-3 font-ui text-sm font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  Ticket Saved
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" />
                  {downloading ? "Preparing PNG…" : "Download PNG Ticket"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setStep("form")}
              className="inline-flex items-center gap-2 rounded-full border border-[#d8b978]/55 text-[#f5ecda] px-6 py-3 font-ui text-sm hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4 shrink-0" />
              Change RSVP
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
