/**
 * Shared motion infrastructure for the cinematic layer.
 * - one passive scroll listener + one rAF for every scroll-linked element
 * - elements are only measured while they are near the viewport (IntersectionObserver)
 * - values are written as CSS custom properties, so React never re-renders during scrolling
 */

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Damped spring with a little overshoot, used for "physical" 3D movement (no React state involved). */
export class Spring {
  value: number;
  velocity = 0;
  target: number;
  constructor(initial = 0, private stiffness = 90, private damping = 13, private mass = 1) {
    this.value = initial;
    this.target = initial;
  }
  step(dt: number) {
    const d = Math.min(dt, 0.05);
    const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
    this.velocity += (force / this.mass) * d;
    this.value += this.velocity * d;
    return this.value;
  }
  snap(v: number) {
    this.value = v;
    this.target = v;
    this.velocity = 0;
  }
}

/** Live values shared between the DOM scroll driver and the Three.js scenes (plain object, read in useFrame). */
export const sceneStore = {
  /** 0 → 1 while the hero scrolls out of view */
  hero: 0,
  /** set once the hero 3D scene has drawn its first frame (the intro waits for it, but never for long) */
  heroReady: false,
};

const HERO_SELECTOR = ".hero";

/**
 * Drives every `[data-scene]` / `[data-depth]` element and the pinned accessories track.
 *
 *  --sc  : -1 … 1   position of the element's centre relative to the viewport centre (0 = centred)
 *  --sp  :  0 … 1   progress while the element travels through the viewport
 *  --pin :  0 … 1   progress inside the pinned accessories track
 *
 * Use them with the individual CSS transform properties (translate / scale / rotate), which never clash with the
 * existing `transform`-based reveal animations and hover states.
 */
export function initScrollScenes(root: ParentNode = document): () => void {
  if (prefersReducedMotion()) return () => undefined;

  const tracked = new Set<HTMLElement>();
  const known = new WeakSet<Element>();
  let raf = 0;
  let vh = window.innerHeight;
  let hero: HTMLElement | null = null;
  let track: HTMLElement | null = null;
  let heroVisible = true;
  let trackVisible = false;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const el = e.target as HTMLElement;
        if (el === hero) heroVisible = e.isIntersecting;
        else if (el === track) trackVisible = e.isIntersecting;
        else if (e.isIntersecting) tracked.add(el);
        else tracked.delete(el);
      });
      schedule();
    },
    { rootMargin: "20% 0px 20% 0px" },
  );

  const register = () => {
    root.querySelectorAll<HTMLElement>("[data-scene], [data-depth]").forEach((el) => {
      if (known.has(el)) return;
      known.add(el);
      io.observe(el);
    });
    hero = root.querySelector<HTMLElement>(HERO_SELECTOR);
    if (hero && !known.has(hero)) {
      known.add(hero);
      io.observe(hero);
    }
    track = root.querySelector<HTMLElement>(".accessories-track");
    if (track && !known.has(track)) {
      known.add(track);
      io.observe(track);
    }
  };

  const frame = () => {
    raf = 0;
    vh = window.innerHeight;

    if (hero && heroVisible) {
      const h = hero.offsetHeight || 1;
      const p = clamp01(window.scrollY / h);
      sceneStore.hero = p;
      hero.style.setProperty("--hp", p.toFixed(4));
    }

    if (track && trackVisible) {
      const section = track.firstElementChild as HTMLElement | null;
      const dist = track.offsetHeight - (section?.offsetHeight ?? 0);
      if (section && dist > 0) {
        const top = parseFloat(getComputedStyle(section).top) || 0;
        track.style.setProperty("--pin", clamp01((top - track.getBoundingClientRect().top) / dist).toFixed(4));
      }
    }

    tracked.forEach((el) => {
      const r = el.getBoundingClientRect();
      const centre = r.top + r.height / 2;
      const sc = clamp((centre - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
      const sp = clamp01((vh - r.top) / (vh + r.height));
      el.style.setProperty("--sc", sc.toFixed(4));
      el.style.setProperty("--sp", sp.toFixed(4));
    });
  };

  function schedule() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  register();
  const mo = new MutationObserver(register);
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    mo.disconnect();
    io.disconnect();
    sceneStore.hero = 0;
  };
}
