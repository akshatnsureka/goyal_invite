import { useEffect, useRef, useState } from "react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import {
  ARTWORK,
  buildPersonalizedUrl,
  readPersonalization,
  type Personalization,
} from "./config/event";
import { soundEngine } from "./utils/audio";
import { ParticleCanvas, triggerBurst } from "./components/ParticleCanvas";
import { EnvelopeGate } from "./components/EnvelopeGate";
import { ScrollStory } from "./components/ScrollStory";
import { CountdownSection } from "./components/CountdownSection";
import { InviteSheet } from "./components/InviteSheet";
import { RsvpSection } from "./components/RsvpSection";
import { HostStudio } from "./components/HostStudio";

function detectHostRoute(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return path.endsWith("/host") || hash === "#host";
}

export default function App() {
  const [isHost, setIsHost] = useState<boolean>(() => detectHostRoute());
  const [gateOpen, setGateOpen] = useState<boolean>(() => !detectHostRoute());
  const [muted, setMuted] = useState(false);
  const [personalization, setPersonalization] = useState<Personalization>(() =>
    readPersonalization()
  );
  const [rsvpResetSignal, setRsvpResetSignal] = useState(0);
  const closingRef = useRef<HTMLElement | null>(null);

  // Sync hidden /host route on browser Back/Forward or hash changes
  useEffect(() => {
    const syncRoute = () => {
      const host = detectHostRoute();
      setIsHost(host);
      if (host) {
        setGateOpen(false);
        document.body.classList.remove("lock");
      } else {
        setPersonalization(readPersonalization());
        setGateOpen(true);
      }
    };
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  // Keep body scroll locked only while guest wax-sealed envelope gate is open
  useEffect(() => {
    if (!isHost && gateOpen) {
      document.body.classList.add("lock");
    } else {
      document.body.classList.remove("lock");
    }
    return () => {
      document.body.classList.remove("lock");
    };
  }, [isHost, gateOpen]);

  // Ambient firework sparkle when reaching the closing section
  useEffect(() => {
    const el = closingRef.current;
    if (!el || isHost || gateOpen) return;
    let fired = false;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !fired) {
          fired = true;
          const colors = ["#d8b978", "#f5ecda", "#b3243f"];
          for (let i = 0; i < 6; i++) {
            triggerBurst({
              x: window.innerWidth * Math.random(),
              y: 12,
              count: 28,
              color: colors[i % colors.length],
              gravity: 0.06,
              speed: 3.2,
            });
          }
        }
      },
      { threshold: 0.55 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isHost, gateOpen]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleEnvelopeOpened = () => {
    setGateOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const handleReplay = () => {
    setRsvpResetSignal((n) => n + 1);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setGateOpen(true);
  };

  const handlePreviewGuest = (next: Personalization) => {
    const previewUrl = buildPersonalizedUrl(next);
    window.history.pushState({}, "", previewUrl);
    setPersonalization(next);
    setRsvpResetSignal((n) => n + 1);
    setIsHost(false);
    setGateOpen(true);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const handleExitHostToInvite = () => {
    const cleanPath =
      window.location.pathname.replace(/\/host\/?$/i, "/") || "/";
    window.history.pushState({}, "", cleanPath);
    setPersonalization(readPersonalization());
    setRsvpResetSignal((n) => n + 1);
    setIsHost(false);
    setGateOpen(true);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  if (isHost) {
    return (
      <HostStudio
        onPreviewGuest={handlePreviewGuest}
        onExitToInvite={handleExitHostToInvite}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0406] text-[#f5ecda]">
      <ParticleCanvas />

      {/* Subtle floating sound toggle */}
      <button
        type="button"
        onClick={handleToggleMute}
        aria-pressed={muted}
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        className="fixed right-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-50 inline-flex items-center gap-1.5 rounded-full bg-[#d8b978] text-[#120307] px-3.5 py-2 font-ui text-xs font-medium shadow-[0_8px_22px_rgba(0,0,0,0.5)] hover:bg-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
      >
        {muted ? (
          <>
            <VolumeX className="w-3.5 h-3.5 shrink-0" />
            <span>Unmute</span>
          </>
        ) : (
          <>
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            <span>Sound</span>
          </>
        )}
      </button>

      {/* Wax-Sealed Opening Envelope */}
      <EnvelopeGate
        visible={gateOpen}
        personalization={personalization}
        onOpened={handleEnvelopeOpened}
      />

      <main>
        <ScrollStory ready={!gateOpen} personalization={personalization} />

        <CountdownSection />

        <InviteSheet personalization={personalization} />

        <RsvpSection
          personalization={personalization}
          resetSignal={rsvpResetSignal}
        />

        {/* Closing Royal Farewell (no host tools shown to guests) */}
        <section
          ref={closingRef}
          className="relative min-h-[78svh] flex flex-col items-center justify-center px-4 py-16 max-w-4xl mx-auto"
        >
          <div className="flex items-end justify-center gap-4 sm:gap-10 mb-6">
            <img
              src={ARTWORK.elephant}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block w-36 md:w-44 aspect-square object-contain art-blend-dark opacity-90"
            />
            <img
              src={ARTWORK.welcomeHost}
              alt="Traditional Rajasthani palace host bidding farewell with Namaste"
              referrerPolicy="no-referrer"
              className="h-44 sm:h-52 w-auto object-contain art-blend-dark gentle-sway"
            />
            <img
              src={ARTWORK.elephant}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block w-36 md:w-44 aspect-square object-contain art-blend-dark -scale-x-100 opacity-90"
            />
          </div>

          <h2 className="font-display text-[clamp(2.4rem,9vw,4.5rem)] text-[#d8b978] leading-tight text-balance">
            THE NIGHT AWAITS.
          </h2>
          <p className="font-serif-editorial text-xl sm:text-2xl text-[#f5ecda]/90 tracking-wide mt-2 max-w-lg text-balance">
            SEE YOU ON THE OTHER SIDE OF MIDNIGHT.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-6 py-2.5 font-ui text-sm font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              Replay invitation
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
