import { MapPin, Share2 } from "lucide-react";
import {
  ARTWORK,
  EVENT,
  getGoogleMapsUrl,
  getWhatsAppShareUrl,
  type Personalization,
} from "../config/event";

interface InviteSheetProps {
  personalization: Personalization;
}

export function InviteSheet({ personalization }: InviteSheetProps) {
  const hasGuest = Boolean(personalization.guest.trim());

  return (
    <section
      id="invite"
      className="relative max-w-[920px] mx-auto px-4 pt-16 pb-12"
    >
      <div className="toran rounded-t-sm opacity-95" aria-hidden="true" />

      <div
        className="parchment-sheet relative px-6 sm:px-12 py-12 sm:py-16 shadow-[0_30px_65px_rgba(0,0,0,0.72)]"
        style={{ outline: "1px solid rgba(184,150,79,0.6)", outlineOffset: "-12px" }}
      >
        <img
          src={ARTWORK.crest}
          alt=""
          aria-hidden="true"
          className="w-20 h-20 sm:w-24 sm:h-24 mx-auto object-contain mix-blend-multiply opacity-90 mb-3"
        />

        <p className="font-ui text-xs tracking-[0.22em] uppercase text-[#6e4f12]">
          {EVENT.brand} · {EVENT.event}
        </p>

        <h2 className="font-serif-editorial font-medium text-[clamp(2.2rem,7.8vw,4.6rem)] leading-[1.08] tracking-[0.07em] text-[#2a0710] my-4 text-balance">
          YOU ARE INVITED.
        </h2>

        {hasGuest ? (
          <p className="font-serif-editorial text-xl sm:text-2xl text-[#631429] mb-2">
            Dear {personalization.guest}
            {personalization.note ? (
              <span className="block italic text-lg sm:text-xl text-[#4a2b22] mt-1 max-w-xl mx-auto">
                “{personalization.note}”
              </span>
            ) : null}
          </p>
        ) : (
          <p className="font-serif-editorial italic text-xl sm:text-2xl text-[#4a2b22] max-w-lg mx-auto">
            Let’s leave the old year behind and welcome the new one together.
          </p>
        )}

        <div className="grid grid-cols-[1fr_auto_1fr] gap-3 sm:gap-6 items-center my-8 py-6 border-y border-[#b8964f]/55 text-[clamp(1.05rem,3.6vw,1.9rem)] text-[#2a0710]">
          <p>
            <span className="block font-ui text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#6e4f12] mb-1">
              {EVENT.weekday}
            </span>
            {EVENT.monthYear}
          </p>
          <b className="font-serif-editorial font-semibold text-[clamp(3.6rem,15vw,7rem)] leading-none text-[#4a0c1c] tabular-nums">
            {EVENT.dayNumber}
          </b>
          <p>
            <span className="block font-ui text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#6e4f12] mb-1">
              Starting at
            </span>
            {EVENT.timeLabel}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-[#2a0710]">
          <div>
            <span className="font-ui text-xs tracking-[0.2em] uppercase text-[#6e4f12]">
              Venue
            </span>
            <strong className="block font-serif-editorial text-2xl font-semibold leading-snug mt-1.5">
              {EVENT.venue}
            </strong>
            <small className="block font-ui text-xs text-[#5a3a30] mt-1">
              {EVENT.city}
            </small>
          </div>
          <div>
            <span className="font-ui text-xs tracking-[0.2em] uppercase text-[#6e4f12]">
              Dress code
            </span>
            <strong className="block font-serif-editorial text-2xl font-semibold leading-snug mt-1.5">
              {EVENT.dress}
            </strong>
            <small className="block font-ui text-xs text-[#5a3a30] mt-1">
              {EVENT.dressNote}
            </small>
          </div>
          <div>
            <span className="font-ui text-xs tracking-[0.2em] uppercase text-[#6e4f12]">
              Hosted by
            </span>
            <strong className="block font-serif-editorial text-2xl font-semibold leading-snug mt-1.5">
              {EVENT.hosts}
            </strong>
            <small className="block font-ui text-xs text-[#5a3a30] mt-1">
              With warmth &amp; love
            </small>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
        <a
          href={getGoogleMapsUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-6 py-2.5 font-ui text-sm font-medium hover:bg-[#f4dda4] transition-colors whitespace-nowrap"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          Get directions
        </a>
        <a
          href={getWhatsAppShareUrl(undefined, personalization.guest)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#d8b978]/55 text-[#f5ecda] px-6 py-2.5 font-ui text-sm hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          Share on WhatsApp
        </a>
      </div>
    </section>
  );
}
