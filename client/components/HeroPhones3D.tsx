import { asset } from "@/lib/utils";
import { Component, MutableRefObject, PointerEvent as ReactPointerEvent, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Spring, clamp01, sceneStore } from "@/lib/motion";

const MODEL = asset("/models/iphone.glb");
const H = 3.1;
const SPIN_SPEED = 0.45;

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function silkCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const warp = Math.sin(v * 4.6 + Math.sin(u * 3.1 + 1.3) * 1.5) * 0.85 + Math.sin(u * 2.3 - v * 3.4) * 0.45;
      const fold = 0.5 + 0.5 * Math.sin((u * 2.6 + v * 1.9 + warp) * 4.4);
      const band = 0.22 + 0.78 * Math.exp(-Math.pow((u * 0.75 + v * 0.95 - 0.92) / 0.6, 2));
      const hi = Math.pow(fold, 7) * 0.8 + Math.pow(fold, 2) * 0.28;
      const val = Math.min(1, 0.02 + band * (hi * 0.88 + 0.05));
      const i = (y * w + x) * 4;
      img.data[i] = val * 236;
      img.data[i + 1] = val * 240;
      img.data[i + 2] = Math.min(255, val * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function lockScreen() {
  const w = 1024;
  const h = 2224;
  const silk = silkCanvas(384, 834);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const sans = 'Inter, "SF Pro Display", system-ui, sans-serif';

  const draw = () => {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(silk, 0, 0, w, h);

    const vignette = ctx.createLinearGradient(0, 0, 0, h);
    vignette.addColorStop(0, "rgba(0,0,0,.55)");
    vignette.addColorStop(0.32, "rgba(0,0,0,.08)");
    vignette.addColorStop(0.75, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.45)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    ctx.font = `600 46px ${sans}`;
    ctx.textAlign = "left";
    ctx.fillText("9:41", 120, 112);

    ctx.save();
    ctx.translate(w - 120, 96);
    [10, 16, 22, 28].forEach((bh, i) => ctx.fillRect(-196 + i * 13, -bh + 4, 9, bh));
    ctx.beginPath();
    ctx.arc(-108, 6, 34, Math.PI * 1.22, Math.PI * 1.78);
    ctx.lineTo(-108, 6);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,.45)";
    ctx.beginPath();
    ctx.roundRect(-76, -22, 66, 32, 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-71, -17, 50, 22, 5);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.45)";
    ctx.beginPath();
    ctx.roundRect(-6, -10, 5, 10, 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,.86)";
    ctx.font = `500 54px ${sans}`;
    ctx.fillText("Friday, December 4", w / 2, 330);
    ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.font = `600 300px ${sans}`;
    ctx.shadowColor = "rgba(0,0,0,.25)";
    ctx.shadowBlur = 30;
    ctx.fillText("9:41", w / 2, 610);
    ctx.shadowBlur = 0;

    [180, w - 180].forEach((x) => {
      ctx.fillStyle = "rgba(40,40,46,.55)";
      ctx.beginPath();
      ctx.arc(x, h - 250, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.12)";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(180 - 14, h - 290, 28, 52, 6);
    ctx.fill();
    ctx.fillRect(180 - 8, h - 238, 16, 30);
    ctx.beginPath();
    ctx.roundRect(w - 180 - 40, h - 276, 80, 56, 10);
    ctx.fill();
    ctx.fillStyle = "rgba(40,40,46,1)";
    ctx.beginPath();
    ctx.arc(w - 180, h - 248, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath();
    ctx.roundRect(w / 2 - 150, h - 60, 300, 14, 7);
    ctx.fill();
  };

  draw();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = false;
  document.fonts?.ready.then(() => {
    draw();
    t.needsUpdate = true;
  });
  return t;
}

function screenMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: "#000000",
    emissive: "#ffffff",
    emissiveMap: lockScreen(),
    emissiveIntensity: 1,
    roughness: 0.08,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });
}

function marble(w: number, h: number, seed: number, veins: number) {
  return canvasTexture(w, h, (ctx) => {
    const rand = rng(seed);
    ctx.fillStyle = "#0d0d0f";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 20 + rand() * Math.min(w, h) * 0.35;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.006 + rand() * 0.012})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const vein = (x: number, y: number, a: number, steps: number, width: number, alpha: number, depth: number) => {
      const pts: [number, number][] = [[x, y]];
      for (let s = 0; s < steps; s++) {
        a += (rand() - 0.5) * 0.7;
        x += Math.cos(a) * 4;
        y += Math.sin(a) * 4;
        pts.push([x, y]);
        if (depth < 2 && rand() < 0.025) vein(x, y, a + (rand() - 0.5) * 1.8, steps * 0.4, width * 0.6, alpha * 0.8, depth + 1);
      }
      const stroke = (lw: number, al: number, blur: number) => {
        ctx.filter = blur ? `blur(${blur}px)` : "none";
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.strokeStyle = `rgba(235,235,240,${al})`;
        ctx.lineWidth = lw;
        ctx.stroke();
      };
      stroke(width * 5, alpha * 0.18, 4);
      stroke(width, alpha, 0);
    };
    for (let i = 0; i < veins; i++) vein(rand() * w, rand() * h, rand() * Math.PI * 2, 80 + rand() * 140, 0.5 + rand() * 0.9, 0.12 + rand() * 0.3, 0);
    ctx.filter = "none";
  });
}

function twistedRibbon(radius: number, width: number, thick: number, seg = 480, rs = 24) {
  const pos: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Vector3();
  const t3 = new THREE.Vector3();
  const rd = new THREE.Vector3();
  const d = new THREE.Vector3();
  const d2 = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    c.set(radius * Math.cos(t), 0, radius * Math.sin(t));
    t3.set(-Math.sin(t), 0, Math.cos(t));
    rd.set(Math.cos(t), 0, Math.sin(t));
    const phi = 0.78 - 0.5 * Math.cos(2 * t);
    d.copy(up).multiplyScalar(Math.cos(phi)).addScaledVector(rd, Math.sin(phi));
    d2.crossVectors(t3, d).normalize();
    for (let j = 0; j < rs; j++) {
      const a = (j / rs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.45);
      const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.45);
      p.copy(c).addScaledVector(d, (sx * width) / 2).addScaledVector(d2, (sy * thick) / 2);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < seg; i++) {
    const n = (i + 1) % seg;
    for (let j = 0; j < rs; j++) {
      const m = (j + 1) % rs;
      const a = i * rs + j;
      const b = n * rs + j;
      const cc = n * rs + m;
      const dd = i * rs + m;
      idx.push(a, dd, b, b, dd, cc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function useAssets() {
  return useMemo(() => {
    const ribbon = twistedRibbon(2.45, 0.3, 0.05);
    const chrome = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.06, envMapIntensity: 1.6, side: THREE.DoubleSide });
    const top = marble(1024, 1024, 11, 9);
    const side = marble(2048, 200, 23, 16);
    side.wrapS = THREE.RepeatWrapping;
    const marbleMat = (map: THREE.Texture, roughness: number, envMapIntensity: number) =>
      new THREE.MeshStandardMaterial({ map, roughness, metalness: 0, envMapIntensity });
    const topMat = marbleMat(top, 0.55, 0.18);
    const pedestal = [marbleMat(side, 0.24, 0.5), topMat, topMat];
    return { ribbon, chrome, pedestal };
  }, []);
}

function IPhone(props: JSX.IntrinsicElements["group"]) {
  const { scene } = useGLTF(MODEL);
  const { object, scale, offset } = useMemo(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const m = mesh.material as THREE.Material | undefined;
      if (m?.name === "COLOUR_Silver_Screen") mesh.material = screenMaterial();
    });
    const object = scene.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    return { object, scale: H / size.y, offset: center.negate() };
  }, [scene]);
  return (
    <group {...props}>
      <group scale={scale}>
        <primitive object={object} position={offset} />
      </group>
    </group>
  );
}

useGLTF.preload(MODEL);

export type Drag = { active: boolean; angle: number; tilt: number; velocity: number };

const ease = (x: number) => 1 - Math.pow(1 - x, 4);

function CameraAim() {
  const camera = useThree((s) => s.camera);
  useEffect(() => camera.lookAt(0, -0.2, 0), [camera]);
  return null;
}

/** normalised pointer over the hero (-1 … 1, y up) — written by DOM events, read in the render loop, never in React state */
export type Pointer = { x: number; y: number; inside: boolean };

/** soft elliptical blob that sits under the phones; it shrinks and fades while they float higher */
function useShadowTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(0,0,0,.85)");
    g.addColorStop(0.45, "rgba(0,0,0,.38)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

function Scene({ reduced, drag, pointer, onReady }: { reduced: boolean; drag: MutableRefObject<Drag>; pointer: MutableRefObject<Pointer>; onReady: () => void }) {
  const a = useAssets();
  const shadowMap = useShadowTexture();
  const spin = useRef<THREE.Group>(null);
  const float = useRef<THREE.Group>(null);
  const rig = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const rimCool = useRef<THREE.DirectionalLight>(null);
  const rimWarm = useRef<THREE.DirectionalLight>(null);
  const sweep = useRef<THREE.DirectionalLight>(null);
  const start = useRef<number | null>(null);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMappingExposure = 0.95; // highlights stay natural instead of clipping
  }, [gl]);
  const motion = useRef({
    tiltX: new Spring(0, 70, 12),
    tiltY: new Spring(0, 70, 12),
    camX: new Spring(0, 40, 10),
    spot: 0,
    scroll: 0,
  });

  useEffect(() => {
    const id = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(id);
  }, [onReady]);

  useEffect(() => () => shadowMap.dispose(), [shadowMap]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (start.current === null) start.current = t;
    const p = reduced ? 1 : ease(Math.min(1, (t - start.current) / 2.4));
    const d = drag.current;
    const step = Math.min(dt, 0.05);
    const m = motion.current;
    const ptr = pointer.current;

    // ---- scroll-linked: the hero leaves as the page scrolls (scale / depth / rotation) ----
    m.scroll += (sceneStore.hero - m.scroll) * (1 - Math.exp(-step * 6));
    const hs = reduced ? 0 : m.scroll;

    if (!d.active) {
      d.angle += d.velocity * step + SPIN_SPEED * step * p;
      d.velocity *= Math.exp(-step * 2.5);
      d.tilt *= Math.exp(-step * 2);
    }
    if (spin.current) {
      const target = d.angle - (1 - p) * 2.2 + hs * 1.1;
      spin.current.rotation.y += (target - spin.current.rotation.y) * (1 - Math.exp(-step * 10));
      spin.current.rotation.x += (d.tilt + hs * 0.22 - spin.current.rotation.x) * (1 - Math.exp(-step * 8));
    }

    // ---- pointer-responsive, spring-based tilt (subtle, physically damped) ----
    const live = reduced ? 0 : 1;
    m.tiltY.target = ptr.x * 0.2 * live;
    m.tiltX.target = -ptr.y * 0.1 * live;
    m.camX.target = ptr.x * 0.45 * live;
    if (rig.current) {
      rig.current.rotation.y = m.tiltY.step(step);
      rig.current.rotation.x = m.tiltX.step(step);
    }
    state.camera.position.x = m.camX.step(step);
    state.camera.position.z = 11.2 + hs * 1.8;
    state.camera.lookAt(0, -0.2, 0);

    // ---- floating motion ----
    const bob = reduced ? 0 : Math.sin(t * 0.9) * 0.07;
    const lift = 0.12 + bob - (1 - p) * 1.2 - hs * 0.45;
    if (float.current) {
      float.current.position.y = lift;
      float.current.scale.setScalar((0.8 + 0.2 * p) * (1 - hs * 0.14));
    }
    // contact shadow follows the float height
    if (shadow.current) {
      const h = clamp01((lift + 0.2) / 1.6);
      shadow.current.scale.setScalar(4.1 - h * 0.7);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = (0.62 - h * 0.28) * p;
    }

    // ---- lighting ----
    // soft key spot that follows the pointer (and eases back to a studio position when it leaves)
    m.spot += ((ptr.inside ? 1 : 0) - m.spot) * (1 - Math.exp(-step * 3));
    if (spot.current) {
      spot.current.position.set(ptr.x * 4.5, 6.4 + ptr.y * 1.1, 3.6);
      spot.current.intensity = 22 + m.spot * 10;
    }
    // rim lights orbit slowly behind the phones, so highlights glide along the titanium edges
    const o = reduced ? 0 : t;
    rimCool.current?.position.set(-4.6 + Math.sin(o * 0.31) * 1.8, 2.4 + Math.sin(o * 0.2) * 0.8, -5);
    rimWarm.current?.position.set(4.6 + Math.cos(o * 0.27) * 1.8, 1.1 + Math.cos(o * 0.23) * 0.8, -4.6);
    // a narrow sweeping light produces a travelling reflection across glass and metal
    sweep.current?.position.set(Math.sin(o * 0.45) * 7.5, 2.2, 5.2);
    // environment reflections drift gently with time and pointer
    state.scene.environmentRotation.y = reduced ? 0 : o * 0.05 + ptr.x * 0.35;
  });

  return (
    <>
      <ambientLight intensity={0.1} />
      <spotLight ref={spot} position={[0, 6.4, 3.6]} angle={0.38} penumbra={1} intensity={22} color="#ffffff" />
      <directionalLight position={[-5, 4, 6]} intensity={0.9} />
      <directionalLight ref={rimCool} position={[-4.6, 2.4, -5]} intensity={2.6} color="#c4d4ff" />
      <directionalLight ref={rimWarm} position={[4.6, 1.1, -4.6]} intensity={2.1} color="#ffe8d2" />
      <directionalLight ref={sweep} position={[0, 2.2, 5.2]} intensity={0.55} color="#ffffff" />
      <Environment resolution={512} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={3.6} position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[1.2, 10, 1]} />
        <Lightformer form="rect" intensity={2.8} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[1, 10, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[0, 0.5, 9]} scale={[8, 1, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[2, -2, 6]} rotation-x={-0.3} scale={[3, 0.4, 1]} />
        <Lightformer form="ring" intensity={2} position={[3, 4, 6]} scale={2} />
        <Lightformer form="rect" intensity={2} position={[0, 2, -7]} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[-4, -1, -5]} rotation-y={0.6} scale={[1, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[5, 0, -5]} rotation-y={-0.6} scale={[0.8, 6, 1]} />
      </Environment>
      <group ref={rig}>
        <group ref={float}>
          <group ref={spin}>
            <IPhone position={[-0.68, 0.3, 0.35]} rotation={[0.04, 0.34, 0.3]} />
            <IPhone position={[0.72, 0.18, -0.3]} rotation={[-0.04, Math.PI - 0.3, -0.27]} />
            <group position={[0.05, 0, 0]} rotation={[0.5, 0, 0.36]}>
              <mesh geometry={a.ribbon} material={a.chrome} />
            </group>
          </group>
        </group>
      </group>
      <mesh ref={shadow} position={[0, -2.296, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={4.1} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowMap} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, -2.55, 0]} material={a.pedestal}>
        <cylinderGeometry args={[2.05, 2.05, 0.5, 160, 1]} />
      </mesh>
    </>
  );
}

class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <div className="hero-3d is-fallback" /> : this.props.children;
  }
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function HeroPhones3D() {
  const supported = useMemo(hasWebGL, []);
  if (!supported) return <div className="hero-3d is-fallback" />;
  return (
    <WebGLBoundary>
      <HeroCanvas />
    </WebGLBoundary>
  );
}

function HeroCanvas() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag>({ active: false, angle: 0, tilt: 0, velocity: 0 });
  const last = useRef({ x: 0, y: 0, t: 0 });
  const pointer = useRef<Pointer>({ x: 0, y: 0, inside: false });
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const onReady = useMemo(
    () => () => {
      setReady(true);
      sceneStore.heroReady = true;
      window.dispatchEvent(new Event("b3da:hero-ready"));
    },
    [],
  );

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current.active = true;
    drag.current.velocity = 0;
    last.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    setDragging(true);
  };
  const track = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pointer.current.y = THREE.MathUtils.clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1);
    pointer.current.inside = true;
  };
  const onLeave = () => {
    pointer.current.x = 0;
    pointer.current.y = 0;
    pointer.current.inside = false;
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    track(e);
    const d = drag.current;
    if (!d.active) return;
    const now = performance.now();
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    const dt = Math.max(1, now - last.current.t) / 1000;
    d.angle += dx * 0.012;
    d.tilt = THREE.MathUtils.clamp(d.tilt + dy * 0.006, -0.45, 0.45);
    d.velocity = THREE.MathUtils.clamp((dx * 0.012) / dt, -12, 12);
    last.current = { x: e.clientX, y: e.clientY, t: now };
  };
  const onUp = (e?: ReactPointerEvent<HTMLDivElement>) => {
    if (performance.now() - last.current.t > 80) drag.current.velocity = 0;
    drag.current.active = false;
    setDragging(false);
    // touch has no hover: let the lights and tilt settle once the finger lifts
    if (e && e.pointerType !== "mouse") onLeave();
  };

  return (
    <div
      ref={wrap}
      className={`hero-3d${ready ? " is-ready" : ""}${dragging ? " is-dragging" : ""}`}
      role="img"
      aria-label="دو آیفون تیتانیومی در مدار؛ برای چرخاندن بکشید"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onLeave}
    >
      <Canvas
        dpr={[1, 1.8]}
        frameloop={visible ? "always" : "never"}
        camera={{ fov: 30, position: [0, 0.95, 11.2] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <CameraAim />
        <Suspense fallback={null}>
          <Scene reduced={reduced} drag={drag} pointer={pointer} onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
