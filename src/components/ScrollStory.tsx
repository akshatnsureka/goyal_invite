import { useEffect, useRef } from "react";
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
  const cupsBtnRef = useRef<HTMLButtonElement | null>(null);
  const goldProgressRef = useRef(0);
  const clinkedRef = useRef(false);
  const shownCountRef = useRef(-1);

  const handleClink = () => {
    soundEngine.playGlassClink();
    const rect = cupsBtnRef.current?.getBoundingClientRect();
    if (rect) {
      triggerBurst({
        x: rect.left + rect.width / 2,
        y: rect.top + 38,
        count: 80,
        color: "#e2b16e",
        gravity: 0.18,
        speed: 6.5,
      });
    }
    const cups = rootRef.current?.querySelectorAll(".cup");
    if (cups?.length) {
      gsap.fromTo(
        cups,
        { x: (i: number) => (i ? 26 : -26), rotate: (i: number) => (i ? 5 : -5) },
        {
          x: 0,
          rotate: (i: number) => (i ? -11 : 11),
          duration: 0.34,
          yoyo: true,
          repeat: 1,
          ease: "power3.in",
          onComplete: () => {
            gsap.to(cups, { rotate: 0, duration: 0.35, ease: "power2.out" });
          },
        }
      );
    }
  };

  // GSAP ScrollTrigger timelines
  useEffect(() => {
    if (!ready || !rootRef.current) return;
    clinkedRef.current = false;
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

      // Scene 5: Painted glasses clink & toast lines
      gsap
        .timeline({
          scrollTrigger: { trigger: "#s5", start: "top top", end: "bottom bottom", scrub: 0.6 },
        })
        .from(".cup-two", { x: 180, opacity: 0, duration: 0.8 })
        .from(".toast-line", { opacity: 0, y: 34, stagger: 0.35, duration: 0.7 });

      ScrollTrigger.create({
        trigger: "#s5",
        start: "top -35%",
        once: true,
        onEnter: () => {
          if (!clinkedRef.current) {
            clinkedRef.current = true;
            handleClink();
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

      {/* Scene 5: Painted Cut-Crystal Celebration Glasses */}
      <section className="sc" id="s5">
        <div
          className="st"
          style={{
            background: "radial-gradient(circle at 50% 42%, #3a1a0e 0%, #120504 56%, #0a0406 86%)",
          }}
        >
          <div className="flex flex-col items-center gap-4">
            <button
              ref={cupsBtnRef}
              type="button"
              onClick={handleClink}
              aria-label="Clink the celebration glasses"
              className="bg-transparent border-0 p-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f5ecda] rounded-2xl"
            >
              <div className="flex items-end justify-center gap-0 sm:gap-2">
                <div className="cup origin-bottom-right -mr-6 sm:-mr-8">
                  <img
                    src={ARTWORK.coffeeGlass}
                    alt="Painted cut-crystal celebration glass filled with frothy golden coffee"
                    referrerPolicy="no-referrer"
                    className="h-[min(42svh,310px)] w-auto object-contain art-blend-dark select-none pointer-events-none"
                  />
                </div>
                <div className="cup cup-two origin-bottom-left -ml-6 sm:-ml-8">
                  <img
                    src={ARTWORK.coffeeGlass}
                    alt="Painted cut-crystal celebration glass filled with frothy golden coffee"
                    referrerPolicy="no-referrer"
                    className="h-[min(42svh,310px)] w-auto object-contain art-blend-dark -scale-x-100 select-none pointer-events-none"
                  />
                </div>
              </div>
            </button>
            <p className="font-serif-editorial italic text-xl text-[#f5ecda]/85 -mt-2">
              Tap the glasses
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
