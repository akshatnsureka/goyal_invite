import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ARTWORK, EVENT, type Personalization } from "../config/event";
import { soundEngine } from "../utils/audio";
import { triggerBurst } from "./ParticleCanvas";

gsap.registerPlugin(ScrollTrigger);

interface ScrollStoryProps {
  ready: boolean;
  personalization: Personalization;
}

export function ScrollStory({ ready, personalization }: ScrollStoryProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const goldCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const teaBtnRef = useRef<HTMLButtonElement | null>(null);
  const goldProgressRef = useRef(0);
  const pouredOnceRef = useRef(false);
  const shownCountRef = useRef(-1);
  const [pourTarget, setPourTarget] = useState<"left" | "right">("left");
  const [isPouring, setIsPouring] = useState(true);
  const [fillLeft, setFillLeft] = useState(0.85);
  const [fillRight, setFillRight] = useState(0.35);

  const pourTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pourTimeoutRef.current) window.clearTimeout(pourTimeoutRef.current);
    };
  }, []);

  const handlePourToggle = (forcedTarget?: "left" | "right") => {
    const nextTarget = forcedTarget ?? (pourTarget === "left" ? "right" : "left");
    const isSwitching = nextTarget !== pourTarget;
    if (pourTimeoutRef.current) window.clearTimeout(pourTimeoutRef.current);

    if (isSwitching) {
      setIsPouring(false);
      setPourTarget(nextTarget);
      pourTimeoutRef.current = window.setTimeout(() => {
        setIsPouring(true);
        soundEngine.playTeaPour();
        if (nextTarget === "left") {
          setFillLeft(1);
        } else {
          setFillRight(1);
        }
        const rect = teaBtnRef.current?.getBoundingClientRect();
        if (rect) {
          triggerBurst({
            x: rect.left + rect.width * (nextTarget === "left" ? 0.274 : 0.726),
            y: rect.top + rect.height * 0.65,
            count: 26,
            color: "#e6b46c",
            gravity: 0.14,
            speed: 3.1,
          });
        }
      }, 420);
      return;
    }

    setPourTarget(nextTarget);
    setIsPouring(true);
    soundEngine.playTeaPour();
    if (nextTarget === "left") {
      setFillLeft(1);
    } else {
      setFillRight(1);
    }
    const rect = teaBtnRef.current?.getBoundingClientRect();
    if (rect) {
      triggerBurst({
        x: rect.left + rect.width * (nextTarget === "left" ? 0.274 : 0.726),
        y: rect.top + rect.height * 0.65,
        count: 26,
        color: "#e6b46c",
        gravity: 0.14,
        speed: 3.1,
      });
    }
  };

  // GSAP ScrollTrigger timelines
  useEffect(() => {
    if (!ready || !rootRef.current) return;
    pouredOnceRef.current = false;
    shownCountRef.current = -1;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      goldProgressRef.current = 0.65;
      const hello = rootRef.current.querySelector("#hello-2027") as HTMLElement | null;
      if (hello) hello.style.opacity = "1";
      return;
    }

    const ctx = gsap.context(() => {
      const counts = gsap.utils.toArray<HTMLElement>(".count-num");
      const hello = rootRef.current?.querySelector("#hello-2027");

      const updateCount = (p: number) => {
        const k = p < 0.16 ? -1 : p < 0.33 ? 0 : p < 0.5 ? 1 : p < 0.67 ? 2 : 3;
        if (k === shownCountRef.current) return;
        shownCountRef.current = k;
        counts.forEach((el, i) => {
          gsap.to(el, {
            opacity: i === k ? 1 : 0,
            scale: i === k ? 1 : 1.75,
            duration: 0.35,
            ease: "power2.out",
          });
        });
        if (hello) {
          gsap.to(hello, {
            opacity: k === 3 ? 1 : 0,
            scale: k === 3 ? 1 : 0.35,
            duration: 0.75,
            ease: "back.out(1.4)",
          });
        }
        if (k >= 0 && k < 3) {
          soundEngine.playCountdownTick();
        }
        if (k === 3) {
          const W = window.innerWidth;
          const H = window.innerHeight;
          [0, 320, 680, 1080, 1480].forEach((delay) => {
            window.setTimeout(() => {
              const colors = ["#f4dda4", "#ff7a8a", "#fff6e5"];
              triggerBurst({
                x: W * (0.16 + Math.random() * 0.68),
                y: H * (0.15 + Math.random() * 0.38),
                count: 135,
                color: colors[Math.floor(Math.random() * colors.length)],
                gravity: 0.05,
                speed: 7,
              });
              soundEngine.playFirework();
            }, delay);
          });
        }
      };

      // Scene 2: Welcome parchment card
      gsap.from("#paper-card h1, #paper-card p, #paper-card .crest-reveal", {
        clipPath: "inset(0 100% 0 0)",
        stagger: 0.25,
        duration: 1.15,
        ease: "power2.out",
        scrollTrigger: { trigger: "#s2", start: "top 40%" },
      });
      gsap
        .timeline({
          scrollTrigger: { trigger: "#s2", start: "top top", end: "bottom bottom", scrub: 0.6 },
        })
        .to({}, { duration: 0.85 })
        .to("#paper-card", {
          scale: 1.45,
          rotateX: 28,
          opacity: 0,
          filter: "blur(6px)",
          duration: 1,
        });

      // Scene 3: Carved Haveli Doors opening into glowing courtyard
      gsap
        .timeline({
          scrollTrigger: { trigger: "#s3", start: "top top", end: "bottom bottom", scrub: 0.6 },
        })
        .from(".door-l1", { opacity: 0, y: 36, duration: 0.6 }, 0.15)
        .to(".door-left", { rotateY: 108, duration: 2.1, ease: "power2.inOut" }, 0)
        .to(".door-right", { rotateY: -108, duration: 2.1, ease: "power2.inOut" }, 0)
        .from(".door-l2", { opacity: 0, y: 28, duration: 0.7 }, 1.0)
        .to(".haveli-arch", { scale: 2.5, duration: 1.7, ease: "power2.in" }, 1.65)
        .to(".door-overlay", { opacity: 0, duration: 0.6 }, 2.3)
        .to("#door-stage", { opacity: 0, duration: 0.6 }, 2.75);

      // Scene 4: Liquid gold progress
      ScrollTrigger.create({
        trigger: "#s4",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          goldProgressRef.current = self.progress;
        },
      });

      // Scene 5: Tea pouring stage entrance & toast lines
      gsap
        .timeline({
          scrollTrigger: { trigger: "#s5", start: "top top", end: "bottom bottom", scrub: 0.6 },
        })
        .from(".teacup-right", { y: 24, opacity: 0, duration: 0.8 })
        .from(".toast-line", { opacity: 0, y: 34, stagger: 0.35, duration: 0.7 });

      ScrollTrigger.create({
        trigger: "#s5",
        start: "top -20%",
        once: true,
        onEnter: () => {
          if (!pouredOnceRef.current) {
            pouredOnceRef.current = true;
            handlePourToggle("left");
          }
        },
      });

      // Scene 6: 3 · 2 · 1 Countdown to 2027
      ScrollTrigger.create({
        trigger: "#s6",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => updateCount(self.progress),
        onLeaveBack: () => {
          shownCountRef.current = -1;
        },
      });

      ScrollTrigger.refresh();
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, [ready]);

  // Liquid gold WebGL shader with refracted typography
  useEffect(() => {
    const cv = goldCanvasRef.current;
    if (!cv) return;
    const gl = cv.getContext("webgl");
    if (!gl) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowSpec = (navigator.hardwareConcurrency || 4) <= 4;

    const textCanvas = document.createElement("canvas");
    textCanvas.width = 1024;
    textCanvas.height = 1024;

    const drawWords = () => {
      const ctx = textCanvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, 1024, 1024);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = '112px "Rozha One", serif';
      ["ONE LAST", "NIGHT.", "ONE NEW", "BEGINNING."].forEach((line, i) => {
        ctx.fillText(line, 512, [300, 420, 640, 760][i], 960);
      });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    };

    const compileShader = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vs = compileShader(
      gl.VERTEX_SHADER,
      "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"
    );
    const fs = compileShader(
      gl.FRAGMENT_SHADER,
      `precision mediump float;
      uniform vec2 R, M;
      uniform float T, S;
      uniform sampler2D X;
      float h(vec2 p){
        p += .6 * vec2(sin(p.y * 1.7 + T * .5), cos(p.x * 1.5 - T * .4));
        p += .4 * vec2(sin(p.y * 2.9 - T * .3), cos(p.x * 3.1 + T * .6));
        float d = length(p - M * 3.);
        return sin(p.x * 1.6 + p.y) + sin(p.y * 2.1 - T * .3) * .6 + sin(d * 14. - T * 5.) * .18 * exp(-d * 2.5);
      }
      void main(){
        vec2 uv = gl_FragCoord.xy / R;
        vec2 p = (gl_FragCoord.xy / min(R.x, R.y)) * 3.;
        float a = h(p), e = .03;
        vec3 n = normalize(vec3(a - h(p + vec2(e, 0.)), a - h(p + vec2(0., e)), e * 2.2));
        float level = smoothstep(.0, .04, S * 1.9 - uv.y + a * .09 - .15);
        vec3 r = reflect(vec3(0., 0., -1.), n);
        float l = .5 + .5 * sin(r.x * 4. + r.y * 5.);
        vec3 au = mix(vec3(.25, .11, .02), vec3(.95, .72, .34), l) + pow(max(dot(n, normalize(vec3(-.4, .6, .7))), 0.), 30.);
        vec3 col = mix(vec3(.07, .015, .04), au, level);
        vec2 q = (gl_FragCoord.xy - .5 * R) / min(R.x, R.y) + .5;
        q += n.xy * (.02 + .03 * level);
        q.y = 1. - q.y;
        float w = texture2D(X, q).a * step(0., q.y) * step(q.y, 1.);
        col = mix(col, mix(vec3(.96, .92, .85), vec3(.2, .02, .07), level), w);
        gl_FragColor = vec4(col, 1.);
      }`
    );

    if (!vs || !fs) return;
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    drawWords();
    document.fonts?.load('112px "Rozha One"').then(drawWords).catch(() => {});

    const uR = gl.getUniformLocation(prog, "R");
    const uM = gl.getUniformLocation(prog, "M");
    const uT = gl.getUniformLocation(prog, "T");
    const uS = gl.getUniformLocation(prog, "S");

    let pointer = [0.5, 0.5];
    let inView = true;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const k = Math.min(r.width, r.height) || 1;
      pointer = [(e.clientX - r.left) / k, (r.bottom - e.clientY) / k];
    };
    cv.addEventListener("pointermove", onMove, { passive: true });

    const observer = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    });
    observer.observe(cv);

    const draw = (ms: number) => {
      if (inView) {
        const dpr = Math.min(window.devicePixelRatio || 1, lowSpec ? 1 : 1.5);
        const w = Math.max(1, (cv.clientWidth * dpr) | 0);
        const h = Math.max(1, (cv.clientHeight * dpr) | 0);
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
          gl.viewport(0, 0, w, h);
        }
        gl.uniform2f(uR, w, h);
        gl.uniform2f(uM, pointer[0], pointer[1]);
        gl.uniform1f(uT, reduced ? 1 : ms / 1000);
        gl.uniform1f(uS, goldProgressRef.current);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      cv.removeEventListener("pointermove", onMove);
    };
  }, []);

  const hasGuest = Boolean(personalization.guest.trim());

  return (
    <div ref={rootRef}>
      {/* Scene 2: Welcome Parchment */}
      <section className="sc" id="s2">
        <div className="st">
          <div
            id="paper-card"
            className="parchment-sheet relative w-[min(92vw,660px)] min-h-[min(68svh,470px)] flex flex-col items-center justify-center gap-4 px-8 py-14 shadow-[0_32px_70px_rgba(0,0,0,0.72)]"
            style={{ outline: "1px solid rgba(184,150,79,0.65)", outlineOffset: "-16px" }}
          >
            <img
              src={ARTWORK.crest}
              alt=""
              aria-hidden="true"
              className="crest-reveal w-20 h-20 sm:w-24 sm:h-24 object-contain mix-blend-multiply opacity-90"
            />
            <p className="font-ui text-xs tracking-[0.22em] uppercase text-[#6e4f12]">
              {EVENT.dateLabel}
            </p>
            <h1 className="font-serif-editorial text-[clamp(2.4rem,9vw,4.5rem)] leading-[1.08] tracking-[0.09em] text-[#2a0710] font-medium">
              PADHARO SA
            </h1>
            {hasGuest && (
              <p className="font-serif-editorial text-xl sm:text-2xl text-[#631429]">
                Welcome, {personalization.guest}
              </p>
            )}
            <p className="font-serif-editorial italic text-xl sm:text-2xl text-[#4a2b22] max-w-md text-balance">
              A night of laughter, music, memories and new beginnings awaits.
            </p>
            <p className="font-ui text-[11px] tracking-[0.22em] uppercase text-[#6e4f12] mt-2">
              Scroll to come in
            </p>
          </div>
        </div>
      </section>

      {/* Scene 3: Haveli Palace Doors */}
      <section className="sc" id="s3">
        <div
          id="door-stage"
          className="st relative"
          style={{
            background: "radial-gradient(circle at 50% 50%, #1c050c 0%, #050203 78%)",
            perspective: "1100px",
          }}
        >
          {/* Scalloped arch frame revealing the glowing courtyard interior */}
          <div
            className="haveli-arch relative w-[min(86vw,460px)] h-[74svh] overflow-hidden rounded-t-[50%_26%]"
            style={{
              boxShadow:
                "0 0 0 8px #2a0a12, 0 0 0 11px #d8b978, 0 0 0 28px #140409, 0 0 120px rgba(216,154,60,0.4)",
              transformStyle: "preserve-3d",
            }}
          >
            {/* Glowing Courtyard Painting Revealed Behind Doors */}
            <img
              src={ARTWORK.courtyard}
              alt="Glowing Rajasthani haveli courtyard lit with brass lanterns and diyas"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 50% 62%, rgba(255,232,175,0.12) 0%, rgba(18,3,7,0.42) 85%)",
              }}
            />

            {/* Left Carved Haveli Door Leaf */}
            <div
              className="door-left absolute top-0 bottom-0 left-0 w-1/2 overflow-hidden origin-left border-r border-[#d8b978]/70"
              style={{ backfaceVisibility: "hidden" }}
            >
              <img
                src={ARTWORK.doorLeft}
                alt="Carved antique Rajasthani palace door"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.18]"
              />
            </div>

            {/* Right Mirrored Carved Haveli Door Leaf */}
            <div
              className="door-right absolute top-0 bottom-0 right-0 w-1/2 overflow-hidden origin-right border-l border-[#d8b978]/70"
              style={{ backfaceVisibility: "hidden" }}
            >
              <img
                src={ARTWORK.doorLeft}
                alt="Carved antique Rajasthani palace door"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.18] -scale-x-100"
              />
            </div>
          </div>

          {/* Flanking Miniature Elephants */}
          <div className="hidden md:flex absolute inset-x-0 bottom-4 justify-between px-8 lg:px-16 pointer-events-none z-[1]">
            <img
              src={ARTWORK.elephant}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-44 lg:w-64 object-contain art-blend-dark opacity-90"
            />
            <img
              src={ARTWORK.elephant}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-44 lg:w-64 object-contain art-blend-dark -scale-x-100 opacity-90"
            />
          </div>

          {/* Foreground Narrative Text */}
          <div className="door-overlay absolute z-[2] inset-x-4 bottom-[10%] pointer-events-none drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
            <p className="door-l1 font-display text-[clamp(2.2rem,8vw,4.8rem)] leading-tight text-[#f5ecda]">
              THE NIGHT IS YOUNG.
            </p>
            <p className="door-l2 font-display text-[clamp(1.3rem,4.5vw,2.75rem)] leading-tight text-[#f4dda4] mt-1">
              THE MEMORIES ARE WAITING.
            </p>
          </div>
        </div>
      </section>

      {/* Scene 4: Liquid Gold WebGL Shader */}
      <section className="sc" id="s4">
        <div className="st bg-[#12040a]">
          <canvas
            ref={goldCanvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full"
            style={{ touchAction: "pan-y" }}
          />
          <h2 className="sr-only">One last night. One new beginning.</h2>
        </div>
      </section>

      {/* Scene 5: Animated Royal Teapot Pouring Chai into Teacups */}
      <section className="sc" id="s5">
        <div
          className="st"
          style={{
            background:
              "radial-gradient(circle at 50% 42%, #3a1a0e 0%, #120504 58%, #0a0406 88%)",
          }}
        >
          <div className="flex flex-col items-center gap-3 w-full">
            <button
              ref={teaBtnRef}
              type="button"
              onClick={() => handlePourToggle()}
              aria-label="Pour warm chai into the teacups"
              className="relative w-[min(92vw,420px)] aspect-square bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f5ecda] rounded-3xl"
            >
              {/* Soft warm spotlight beneath the cups */}
              <div
                aria-hidden="true"
                className="absolute inset-x-[8%] bottom-[8%] h-[16%] rounded-full pointer-events-none"
                style={{
                  background:
                    "radial-gradient(ellipse at center, rgba(216,154,60,0.22) 0%, transparent 72%)",
                }}
              />

              {/* Left Painted Teacup (handle mirrored outward) */}
              <div className="absolute left-[4%] bottom-[4%] w-[45%] aspect-square pointer-events-none">
                <img
                  src={ARTWORK.teacup}
                  alt="Ornate painted porcelain teacup on scalloped saucer"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain art-blend-dark -scale-x-100 select-none"
                />
              </div>

              {/* Right Painted Teacup */}
              <div className="teacup-right absolute right-[4%] bottom-[4%] w-[45%] aspect-square pointer-events-none">
                <img
                  src={ARTWORK.teacup}
                  alt="Ornate painted porcelain teacup on scalloped saucer"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain art-blend-dark select-none"
                />
              </div>

              {/* SVG Overlay: Liquid Masala Chai Fill, Ripples, Pouring Stream & Rising Steam */}
              <svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-[3]"
              >
                <defs>
                  <linearGradient id="chaiStreamGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d99446" stopOpacity="0.95" />
                    <stop offset="55%" stopColor="#a85b22" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#c97d36" stopOpacity="0.92" />
                  </linearGradient>
                  <linearGradient id="chaiHighlight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fae2b2" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#e8ae62" stopOpacity="0.2" />
                  </linearGradient>
                  <radialGradient id="chaiPool" cx="50%" cy="42%" r="55%">
                    <stop offset="0%" stopColor="#cf8138" />
                    <stop offset="68%" stopColor="#8f4518" />
                    <stop offset="100%" stopColor="#59260a" />
                  </radialGradient>
                </defs>

                {/* Amber Chai inside Left Teacup */}
                <g
                  style={{
                    opacity: fillLeft,
                    transform: `translateY(${(1 - fillLeft) * 2}px)`,
                    transition: "opacity 0.9s ease, transform 0.9s ease",
                  }}
                >
                  <ellipse
                    cx="27.4"
                    cy="66.2"
                    rx="9.4"
                    ry="2.65"
                    fill="url(#chaiPool)"
                    opacity="0.94"
                  />
                  <ellipse
                    cx="27.4"
                    cy="66.0"
                    rx="7.6"
                    ry="1.8"
                    fill="none"
                    stroke="#f6dcb0"
                    strokeWidth="0.35"
                    opacity="0.45"
                  />
                  {isPouring && pourTarget === "left" && (
                    <>
                      <ellipse
                        cx="27.4"
                        cy="66.1"
                        rx="3.2"
                        ry="0.95"
                        fill="none"
                        stroke="#fae3b7"
                        strokeWidth="0.45"
                        className="tea-ripple"
                      />
                      <circle cx="26.4" cy="64.8" r="0.45" fill="#f7deb0" opacity="0.85" />
                      <circle cx="28.6" cy="64.4" r="0.38" fill="#e9ad62" opacity="0.8" />
                    </>
                  )}
                </g>

                {/* Amber Chai inside Right Teacup */}
                <g
                  style={{
                    opacity: fillRight,
                    transform: `translateY(${(1 - fillRight) * 2}px)`,
                    transition: "opacity 0.9s ease, transform 0.9s ease",
                  }}
                >
                  <ellipse
                    cx="72.6"
                    cy="66.2"
                    rx="9.4"
                    ry="2.65"
                    fill="url(#chaiPool)"
                    opacity="0.94"
                  />
                  <ellipse
                    cx="72.6"
                    cy="66.0"
                    rx="7.6"
                    ry="1.8"
                    fill="none"
                    stroke="#f6dcb0"
                    strokeWidth="0.35"
                    opacity="0.45"
                  />
                  {isPouring && pourTarget === "right" && (
                    <>
                      <ellipse
                        cx="72.6"
                        cy="66.1"
                        rx="3.2"
                        ry="0.95"
                        fill="none"
                        stroke="#fae3b7"
                        strokeWidth="0.45"
                        className="tea-ripple"
                      />
                      <circle cx="71.5" cy="64.8" r="0.45" fill="#f7deb0" opacity="0.85" />
                      <circle cx="73.8" cy="64.3" r="0.38" fill="#e9ad62" opacity="0.8" />
                    </>
                  )}
                </g>

                {/* Continuous Flowing Masala Chai Stream */}
                {isPouring && (
                  <g>
                    <path
                      d={
                        pourTarget === "left"
                          ? "M 31.3 29.8 Q 27.6 38 27.4 66.2"
                          : "M 68.7 29.8 Q 72.4 38 72.6 66.2"
                      }
                      fill="none"
                      stroke="url(#chaiStreamGrad)"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                    <path
                      d={
                        pourTarget === "left"
                          ? "M 31.1 30.0 Q 27.5 38 27.4 66.0"
                          : "M 68.9 30.0 Q 72.5 38 72.6 66.0"
                      }
                      fill="none"
                      stroke="url(#chaiHighlight)"
                      strokeWidth="0.7"
                      strokeLinecap="round"
                      className="tea-stream"
                    />
                  </g>
                )}

                {/* Warm Steam Wisps rising from both cups */}
                <path
                  d="M 24.5 60 C 23 55 26 52 24.5 47"
                  fill="none"
                  stroke="#f5ecda"
                  strokeWidth="0.55"
                  strokeLinecap="round"
                  className="steam-wisp"
                  opacity="0.5"
                />
                <path
                  d="M 30 61 C 31.5 56 28.5 53 30.2 48"
                  fill="none"
                  stroke="#f5ecda"
                  strokeWidth="0.5"
                  strokeLinecap="round"
                  className="steam-wisp-delay"
                  opacity="0.45"
                />
                <path
                  d="M 70 60 C 68.5 55 71.5 52 70 47"
                  fill="none"
                  stroke="#f5ecda"
                  strokeWidth="0.55"
                  strokeLinecap="round"
                  className="steam-wisp-delay"
                  opacity="0.45"
                />
                <path
                  d="M 75.2 61 C 76.7 56 73.7 53 75.4 48"
                  fill="none"
                  stroke="#f5ecda"
                  strokeWidth="0.5"
                  strokeLinecap="round"
                  className="steam-wisp"
                  opacity="0.4"
                />
              </svg>

              {/* Tilted Antique Brass Rajasthani Teapot */}
              <div
                className="absolute top-[2%] left-[26%] w-[48%] aspect-square pointer-events-none z-[4] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform:
                    pourTarget === "left"
                      ? "rotate(-28deg)"
                      : "scaleX(-1) rotate(-28deg)",
                }}
              >
                <img
                  src={ARTWORK.teapot}
                  alt="Antique Rajasthani brass and burgundy teapot pouring tea"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain art-blend-dark select-none drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
                />
              </div>
            </button>

            <p className="font-serif-editorial italic text-xl text-[#f5ecda]/85 -mt-1">
              Tap to pour into the {pourTarget === "left" ? "other" : "first"} cup
            </p>
            <div className="space-y-1">
              <p className="toast-line font-display text-[clamp(1.75rem,6vw,3.1rem)] text-[#d8b978]">
                GOOD VIBES.
              </p>
              <p className="toast-line font-display text-[clamp(1.75rem,6vw,3.1rem)] text-[#d8b978]">
                GREAT COMPANY.
              </p>
              <p className="toast-line font-display text-[clamp(1.75rem,6vw,3.1rem)] text-[#d8b978]">
                ENDLESS STORIES.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Scene 6: 3 · 2 · 1 Countdown to 2027 */}
      <section className="sc" id="s6" style={{ height: "280vh" }}>
        <div
          className="st"
          style={{
            background: "linear-gradient(180deg, #020314 0%, #171034 68%, #4a0c1c 100%)",
          }}
        >
          {["3", "2", "1"].map((num) => (
            <div
              key={num}
              className="count-num font-display absolute text-[clamp(9rem,45vw,21rem)] text-[#d8b978] opacity-0 pointer-events-none"
              style={{
                textShadow:
                  "1px 1px #9c7a3f, 3px 3px #8a6a34, 5px 5px #6f5328, 7px 7px #52391a, 0 30px 60px rgba(0,0,0,0.85)",
              }}
            >
              {num}
            </div>
          ))}
          <h2
            id="hello-2027"
            className="font-display absolute text-[clamp(3.6rem,16vw,9.5rem)] text-[#f5ecda] opacity-0 pointer-events-none leading-none"
            style={{ textShadow: "0 0 42px rgba(216,185,120,0.75)" }}
          >
            HELLO 2027!
          </h2>
        </div>
      </section>
    </div>
  );
}
