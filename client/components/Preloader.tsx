import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion, sceneStore } from "@/lib/motion";

const KEY = "b3da-intro-seen";
/** the intro is never shorter than this (so the light sweep can finish) … */
const MIN_MS = 1250;
/** … and never longer than this, even if the 3D model is slow or fails to load */
const MAX_MS = 2600;
const LEAVE_MS = 1000;

const seen = () => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    /* private mode: the intro may replay on reload, which is fine */
  }
};

type Phase = "show" | "leave" | "gone";

/**
 * Short brand intro: wordmark + one light sweep, then a curtain that lifts into the existing hero.
 * - plays once per browser session (not on SPA navigation / returning to the page)
 * - skipped with prefers-reduced-motion
 * - never waits for the 3D model; any click, tap or key press skips it
 */
export default function Preloader() {
  const [phase, setPhase] = useState<Phase>(() => (typeof window === "undefined" || prefersReducedMotion() || seen() ? "gone" : "show"));
  const ref = useRef<HTMLDivElement>(null);

  // while the intro is up, the hero's reveal animations wait (see `html[data-boot]` in global.css)
  useLayoutEffect(() => {
    if (phase === "gone") return;
    const root = document.documentElement;
    if (phase === "show") {
      root.dataset.boot = "1";
      root.style.overflow = "hidden";
    } else {
      delete root.dataset.boot;
      root.style.overflow = "";
    }
    return () => {
      delete root.dataset.boot;
      root.style.overflow = "";
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "show") return;
    ref.current?.setAttribute("inert", "");
    const start = performance.now();
    const timers: number[] = [];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      markSeen();
      setPhase("leave");
    };
    const afterMin = () => timers.push(window.setTimeout(finish, Math.max(0, MIN_MS - (performance.now() - start))));
    if (sceneStore.heroReady) afterMin();
    else window.addEventListener("b3da:hero-ready", afterMin, { once: true });
    timers.push(window.setTimeout(finish, MAX_MS));

    const skip = () => finish();
    window.addEventListener("keydown", skip);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("b3da:hero-ready", afterMin);
      window.removeEventListener("keydown", skip);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "leave") return;
    const t = window.setTimeout(() => setPhase("gone"), LEAVE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div ref={ref} className={`intro is-${phase}`} aria-hidden="true" onPointerDown={() => { markSeen(); setPhase("leave"); }}>
      <div className="intro-mark" dir="ltr">
        <span className="intro-word">
          brand<b>3D</b>A
        </span>
        <i className="intro-sweep" />
      </div>
      <span className="intro-line" />
    </div>
  );
}
