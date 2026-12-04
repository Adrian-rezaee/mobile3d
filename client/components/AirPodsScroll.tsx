import { asset } from "@/lib/utils";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PODIUM } from "@/components/PodiumBackdrop";

const MODEL = asset("/models/airpods_pro.glb");
const SIZE = 3.9;
/** camera height; it looks straight ahead */
const CAM_Y = 0.2;
/** the clip loops (open → earbud lifts out → back → close); scrolling plays only the opening part, 0s → END seconds */
const END = 3;
/** share of the pinned scroll used to scrub the opening; the rest is a short hold while the turntable starts */
const ANIM_END = 0.82;
/** turntable speed (rad/s) → one full 360° turn in ~9s */
const SPIN = 0.7;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    return () => {
      scene.environment = null;
      tex.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** 0 → 1 while the section is pinned (sticky) inside its tall track. */
function pinProgress(section: HTMLElement, track: HTMLElement) {
  const dist = track.offsetHeight - section.offsetHeight;
  if (dist <= 0) return 0;
  const pinTop = parseFloat(getComputedStyle(section).top) || 0;
  return clamp01((pinTop - track.getBoundingClientRect().top) / dist);
}

function Model({ section, track }: { section: HTMLElement; track: HTMLElement }) {
  const { scene, animations } = useGLTF(MODEL);
  const st = useRef({ cur: 0, yaw: 0, vel: 0 });

  const rig = useMemo(() => {
    const clone = scene.clone(true);
    const mixer = new THREE.AnimationMixer(clone);
    const clip = animations[0];
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();

    // frame the model so the closed case AND the lifted earbuds all fit
    const box = new THREE.Box3();
    for (let t = 0; t <= END + 0.001; t += 0.25) {
      mixer.setTime(t);
      clone.updateMatrixWorld(true);
      box.expandByObject(clone);
    }
    mixer.setTime(0);
    clone.updateMatrixWorld(true);

    const size = box.getSize(new THREE.Vector3());
    clone.position.sub(box.getCenter(new THREE.Vector3()));
    const pivot = new THREE.Group();
    pivot.rotation.order = "YXZ"; // yaw spins around the vertical axis, tilt stays towards the camera
    pivot.add(clone);
    const outer = new THREE.Group();
    outer.add(pivot);
    outer.scale.setScalar(SIZE / Math.max(size.x, size.y, size.z));

    // lowest point and height of the closed / opened model in its resting pose, used to stand it on the podium
    pivot.rotation.set(0.34, 0, 0);
    mixer.setTime(0);
    outer.updateMatrixWorld(true);
    const bottom = new THREE.Box3().setFromObject(outer).min.y;
    mixer.setTime(END);
    outer.updateMatrixWorld(true);
    const top = new THREE.Box3().setFromObject(outer).max.y;
    mixer.setTime(0);
    return { outer, pivot, mixer, bottom, height: top - bottom, baseScale: outer.scale.x };
  }, [scene, animations]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = st.current;

    // scroll → smoothed progress → opening animation (case stays closed until the section is pinned)
    s.cur += (pinProgress(section, track) - s.cur) * (1 - Math.exp(-dt * 8));
    const anim = clamp01(s.cur / ANIM_END);
    rig.mixer.setTime(anim * END);

    // once the earbuds are fully out the model starts a 360° turntable; scrolling back up returns it to the front
    const done = anim > 0.995;
    s.vel += ((done ? SPIN : 0) - s.vel) * (1 - Math.exp(-dt * 2.2));
    if (done || s.vel > 0.02) {
      s.yaw += s.vel * dt;
    } else {
      const TAU = Math.PI * 2;
      let y = ((s.yaw % TAU) + TAU) % TAU;
      if (y > Math.PI) y -= TAU;
      s.yaw = y * Math.exp(-dt * 6);
    }
    rig.pivot.rotation.set(0.4 - anim * 0.06, -0.55 * (1 - anim) + s.yaw, 0);

    // cinematic push-in while the case opens, then the reflections keep drifting during the turntable
    state.camera.position.z = 8.9 - anim * 0.9;
    state.scene.environmentRotation.y = s.yaw * 0.35 + anim * 0.4;

    // stand the model on the centre of the podium drawn in the background image
    const img = section.querySelector<HTMLImageElement>(".podium-bg img");
    if (!img) return;
    const canvas = state.gl.domElement.getBoundingClientRect();
    const bg = img.getBoundingClientRect();
    if (!canvas.height || !bg.height) return;
    const p = img.getAttribute("src") === PODIUM.mobile.src ? PODIUM.mobile : PODIUM.desktop;
    const x = bg.left + bg.width * p.x - canvas.left;
    const y = bg.top + bg.height * p.y - canvas.top;
    const camera = state.camera as THREE.PerspectiveCamera;
    // world units per screen pixel at the depth of the model
    const unit = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / canvas.height;
    // as tall as the room above the podium allows, never wider than the podium itself
    const px = Math.max(120, Math.min(y - 24, canvas.height * 0.66, bg.width * p.width * 0.85));
    const k = (px * unit) / rig.height;
    rig.outer.scale.setScalar(rig.baseScale * k);
    rig.outer.position.set((x - canvas.width / 2) * unit, CAM_Y - (y - canvas.height / 2) * unit - rig.bottom * k, 0);
  });

  return <primitive object={rig.outer} />;
}

function Stage({ section, track, active }: { section: HTMLElement; track: HTMLElement; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.8]}
      camera={{ position: [0, CAM_Y, 8.9], fov: 30 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <Env />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <directionalLight position={[-4, 1, -3]} intensity={0.9} color="#c4d4ff" />
      <directionalLight position={[4, 0.5, -4]} intensity={0.7} color="#ffe8d2" />
      <Suspense fallback={null}>
        <Model section={section} track={track} />
      </Suspense>
    </Canvas>
  );
}

export default function AirPodsScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const [els, setEls] = useState<{ section: HTMLElement; track: HTMLElement } | null>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const section = el.closest<HTMLElement>(".accessories") ?? el;
    const track = (section.parentElement?.classList.contains("accessories-track") ? section.parentElement : section) as HTMLElement;
    setEls({ section, track });

    // phones: the section is taller than the screen, so pin it higher up and only the 3D part stays on screen
    const art = section.querySelector<HTMLElement>(".accessory-art");
    const mq = window.matchMedia("(max-width: 860px)");
    const layout = () => {
      if (mq.matches && art) {
        const copyH = section.offsetHeight - art.offsetHeight;
        track.style.setProperty("--pin-top", `${92 - copyH}px`);
        track.style.setProperty("--sec-h", `${section.offsetHeight}px`);
      } else {
        track.style.removeProperty("--pin-top");
        track.style.removeProperty("--sec-h");
      }
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(section);
    window.addEventListener("resize", layout);

    const loadIO = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "900px 0px" });
    const viewIO = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "120px 0px" });
    loadIO.observe(el);
    viewIO.observe(el);
    return () => {
      loadIO.disconnect();
      viewIO.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", layout);
    };
  }, []);

  return (
    <div ref={ref} className="airpods-stage" role="img" aria-label="ایرپادز پرو؛ باز شدن کیس همراه با اسکرول و چرخش ۳۶۰ درجه">
      {near && els && <Stage section={els.section} track={els.track} active={visible} />}
    </div>
  );
}
