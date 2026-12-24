import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ARTWORK, EVENT, type Personalization } from "../config/event";
import { soundEngine } from "../utils/audio";
import { triggerBurst } from "./ParticleCanvas";

interface EnvelopeGateProps {
  visible: boolean;
  personalization: Personalization;
  onOpened: () => void;
}

export function EnvelopeGate({
  visible,
  personalization,
  onOpened,
}: EnvelopeGateProps) {
  const gateRef = useRef<HTMLDivElement | null>(null);
  const envRef = useRef<HTMLButtonElement | null>(null);
  const sealLeftRef = useRef<HTMLSpanElement | null>(null);
  const sealRightRef = useRef<HTMLSpanElement | null>(null);
  const sealWrapRef = useRef<HTMLSpanElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const letterRef = useRef<HTMLDivElement | null>(null);
  const [opening, setOpening] = useState(false);

  // Reset GSAP transforms whenever the gate is replayed
  useEffect(() => {
    if (!visible) return;
    setOpening(false);
    if (gateRef.current) {
      gsap.set(gateRef.current, { opacity: 1, clearProps: "pointerEvents" });
    }
    const els = [
      sealLeftRef.current,
      sealRightRef.current,
      flapRef.current,
      letterRef.current,
      envRef.current,
    ].filter(Boolean);
    if (els.length) gsap.set(els, { clearProps: "all" });
  }, [visible]);

  // Subtle pointer spotlight on the wine velvet backdrop
  useEffect(() => {
    if (!visible) return;
    const onMove = (e: PointerEvent) => {
      if (!gateRef.current) return;
      gateRef.current.style.setProperty("--mx", `${e.clientX}px`);
      gateRef.current.style.setProperty("--my", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [visible]);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    soundEngine.playEnvelopeOpen();

    const sealRect = sealWrapRef.current?.getBoundingClientRect();
    if (sealRect) {
      triggerBurst({
        x: sealRect.left + sealRect.width / 2,
        y: sealRect.top + sealRect.height / 2,
        count: 75,
        color: "#f2c45a",
        gravity: 0.16,
        speed: 5.5,
      });
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onOpened();
      return;
    }

    const tl = gsap.timeline({ onComplete: onOpened });
    tl.to(sealLeftRef.current, {
      x: -36,
      y: 66,
      rotate: -58,
      opacity: 0,
      duration: 0.6,
      ease: "power2.in",
    })
      .to(
        sealRightRef.current,
        {
          x: 36,
          y: 74,
          rotate: 54,
          opacity: 0,
          duration: 0.6,
          ease: "power2.in",
        },
        "<"
      )
      .to(flapRef.current, {
        rotateX: 180,
        duration: 0.85,
        ease: "power2.inOut",
      })
      .set(flapRef.current, { zIndex: 0 })
      .to(letterRef.current, {
        y: "-106%",
        duration: 0.9,
        ease: "power2.out",
      })
      .set(letterRef.current, { zIndex: 5, z: 60 })
      .to(letterRef.current, {
        y: 0,
        scale: 1.12,
        duration: 0.85,
        ease: "power2.inOut",
      })
      .to(
        gateRef.current,
        {
          opacity: 0,
          duration: 0.7,
          ease: "power2.inOut",
        },
        "+=1.6"
      );
  };

  if (!visible) return null;

  const hasGuest = Boolean(personalization.guest.trim());

  return (
    <div
      ref={gateRef}
      style={{
        background:
          "radial-gradient(circle at var(--mx, 50%) var(--my, 38%), #6a1428 0%, #2d0710 34%, #120307 82%)",
        perspective: "1200px",
      }}
      className="fixed inset-0 z-40 flex flex-col items-center justify-between pt-14 pb-4 px-4 overflow-hidden select-none"
    >
      <div className="toran" aria-hidden="true" />

      {/* Top Greeting */}
      <div className="relative z-10 flex flex-col items-center gap-1 max-w-xl">
        <p className="font-ui text-[11px] tracking-[0.26em] uppercase text-[#d8b978]/90">
          {EVENT.dateLabel} · {EVENT.city}
        </p>
        <p className="font-serif-editorial italic text-xl sm:text-2xl md:text-3xl text-[#f5ecda] text-balance">
          {hasGuest
            ? `An invitation awaits ${personalization.guest}…`
            : "An invitation awaits…"}
        </p>
      </div>

      {/* Center Stage: Flanking Elephants + Royal Velvet Envelope */}
      <div className="relative z-10 w-full max-w-6xl flex items-center justify-center gap-4 lg:gap-12 my-auto py-2">
        {/* Left painted royal elephant (visible on tablet/desktop) */}
        <div className="hidden md:flex w-44 lg:w-64 xl:w-72 shrink-0 justify-end">
          <img
            src={ARTWORK.elephant}
            alt="Royal Jaipur miniature elephant welcoming guests"
            referrerPolicy="no-referrer"
            className="w-full aspect-square object-contain art-blend-dark drop-shadow-2xl opacity-95"
          />
        </div>

        {/* Interactive 3D Envelope */}
        <button
          ref={envRef}
          type="button"
          onClick={handleOpen}
          aria-label={
            hasGuest
              ? `Open the invitation for ${personalization.guest}`
              : "Open the invitation"
          }
          className={`relative w-[min(86vw,430px)] aspect-[3/2] bg-transparent border-0 p-0 cursor-pointer shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-[#f5ecda] ${
            opening ? "" : "env-float"
          }`}
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Envelope Back Interior */}
          <div
            className="absolute inset-0 rounded-[4px]"
            style={{
              background: "linear-gradient(160deg, #420a18 0%, #24040c 100%)",
              boxShadow: "0 44px 70px rgba(0,0,0,0.72), 0 0 0 1px rgba(216,185,120,0.28)",
            }}
          />

          {/* Sliding Parchment Letter Card */}
          <div
            ref={letterRef}
            className="parchment-sheet absolute inset-[4%] z-[1] flex flex-col items-center justify-center gap-1 sm:gap-1.5 rounded-[2px] px-4 py-3"
            style={{ boxShadow: "0 10px 28px rgba(0,0,0,0.45)" }}
          >
            <div className="absolute inset-[5%] border border-[#b8964f]/60 pointer-events-none" />
            <img
              src={ARTWORK.crest}
              alt=""
              aria-hidden="true"
              className="w-10 h-10 sm:w-12 sm:h-12 object-contain mix-blend-multiply opacity-90 -mb-0.5"
            />
            <span className="font-ui text-[9px] sm:text-[11px] tracking-[0.22em] uppercase text-[#8a671c]">
              {hasGuest ? "Specially for" : "31 December 2026"}
            </span>
            <strong className="font-display text-[clamp(1.25rem,5.2vw,2rem)] tracking-[0.06em] text-[#2a0710] leading-tight max-w-full truncate">
              {hasGuest ? personalization.guest : "PADHARO SA"}
            </strong>
            <em className="font-serif-editorial text-sm sm:text-base text-[#5a3a30] leading-tight">
              {hasGuest ? "Padharo Sa · New Year’s Eve" : EVENT.hosts}
            </em>
          </div>

          {/* Front Pocket: Bespoke Crimson Velvet Zardozi Artwork */}
          <div
            className="absolute inset-0 z-[2] rounded-[4px] overflow-hidden"
            style={{
              clipPath: "polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%)",
              boxShadow: "inset 0 -10px 26px rgba(0,0,0,0.45)",
            }}
          >
            <img
              src={ARTWORK.envelope}
              alt="Ornate crimson velvet envelope embroidered with gold zardozi and elephants"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.24]"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(180deg, rgba(20,3,8,0.18) 0%, rgba(20,3,8,0.0) 45%, rgba(16,2,6,0.34) 100%)",
              }}
            />
            <span className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 font-display text-sm sm:text-base tracking-wide text-[#ffe2a0] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] whitespace-nowrap">
              पधारो सा
            </span>
          </div>

          {/* Scalloped Velvet Top Flap */}
          <div
            ref={flapRef}
            className="absolute inset-0 z-[3] origin-top"
            style={{
              filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.55))",
            }}
          >
            <svg
              viewBox="0 0 300 200"
              preserveAspectRatio="none"
              className="w-full h-full block"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="velvetFlap" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#69102a" />
                  <stop offset="65%" stopColor="#4f0a1f" />
                  <stop offset="100%" stopColor="#3c0615" />
                </linearGradient>
              </defs>
              <path
                d="M0 0H300V8Q268 8 262 32Q232 30 228 58Q198 56 192 84Q162 86 150 124Q138 86 108 84Q102 56 72 58Q68 30 38 32Q32 8 0 8Z"
                fill="url(#velvetFlap)"
                stroke="#d8b978"
                strokeWidth="3.5"
              />
              <path
                d="M0 0H300V8Q268 8 262 32Q232 30 228 58Q198 56 192 84Q162 86 150 124Q138 86 108 84Q102 56 72 58Q68 30 38 32Q32 8 0 8Z"
                transform="translate(15 0) scale(.9 .86)"
                fill="none"
                stroke="#d8b978"
                strokeWidth="1.2"
                strokeOpacity="0.6"
              />
              <g transform="translate(150 48)" fill="none" stroke="#d8b978">
                <circle r="24" strokeWidth="2.5" strokeDasharray="2 5" />
                <circle r="17" strokeWidth="1" opacity="0.7" />
                <path
                  d="M0-14Q8-4 0 0-8-4 0-14M0 14Q8 4 0 0-8 4 0 14M-14 0Q-4 8 0 0-4-8-14 0M14 0Q4 8 0 0 4-8 14 0"
                  fill="#b34c14"
                  fillOpacity="0.85"
                />
                <circle r="4.5" fill="#0f7c7a" />
              </g>
            </svg>
          </div>

          {/* Breakable Gold Wax Seal */}
          <span
            ref={sealWrapRef}
            className="absolute z-[4] left-[calc(50%-34px)] top-[calc(59%-34px)] w-[68px] h-[68px] flex"
            style={{
              filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.65))",
            }}
          >
            <span ref={sealLeftRef} className="wax-half" />
            <span ref={sealRightRef} className="wax-half wax-half-right" />
          </span>
        </button>

        {/* Right mirrored painted royal elephant (visible on tablet/desktop) */}
        <div className="hidden md:flex w-44 lg:w-64 xl:w-72 shrink-0 justify-start">
          <img
            src={ARTWORK.elephant}
            alt="Royal Jaipur miniature elephant welcoming guests"
            referrerPolicy="no-referrer"
            className="w-full aspect-square object-contain art-blend-dark -scale-x-100 drop-shadow-2xl opacity-95"
          />
        </div>
      </div>

      {/* Bottom: Tap Prompt + Painted Namaste Host */}
      <div className="relative z-10 flex flex-col items-center gap-1">
        <p className="font-ui text-xs tracking-[0.2em] uppercase text-[#d8b978]">
          Tap seal to unveil
        </p>
        <div className="flex items-end justify-center gap-6">
          <img
            src={ARTWORK.elephant}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="md:hidden w-24 h-24 object-contain art-blend-dark -mb-1"
          />
          <img
            src={ARTWORK.welcomeHost}
            alt="Traditional Rajasthani palace host greeting with Namaste"
            referrerPolicy="no-referrer"
            className="h-[min(20svh,165px)] w-auto object-contain art-blend-dark gentle-sway"
          />
          <img
            src={ARTWORK.elephant}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="md:hidden w-24 h-24 object-contain art-blend-dark -scale-x-100 -mb-1"
          />
        </div>
      </div>
    </div>
  );
}
