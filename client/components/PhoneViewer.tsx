import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { Maximize2, Minimize2, ZoomIn } from "lucide-react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Spring, prefersReducedMotion } from "@/lib/motion";

const BASE_DIST = 7.5;
const MACRO_DIST = 2.6;

/** active: a detail is focused · steer: the camera is still travelling there (or back), so manual zoom is left alone otherwise */
type Focus = { point: THREE.Vector3; active: boolean; steer: boolean };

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

/** soft blob under the phone, so it reads as floating above a surface */
function Shadow({ y }: { y: number }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,.7)");
    g.addColorStop(0.5, "rgba(0,0,0,.25)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.4, 3.4]} />
      <meshBasicMaterial map={map} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Model({ url, focus, macro, reduced, onPick }: { url: string; focus: React.MutableRefObject<Focus>; macro: boolean; reduced: boolean; onPick: () => void }) {
  const { scene } = useGLTF(url);
  const intro = useRef<THREE.Group>(null);
  const springs = useRef({ s: new Spring(reduced ? 1 : 0.88, 60, 11), r: new Spring(reduced ? 0 : -0.9, 40, 9) });
  const { obj, bottom } = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (!m) return;
      if (m.name === "glass") {
        m.transmission = 0;
        m.transmissionMap = null;
        m.transparent = true;
        m.opacity = 0.05;
        m.depthWrite = false;
      } else if ((m.name === "Display" || m.name === "display_back") && m.map) {
        m.emissiveMap = m.map;
        m.emissive.set("#ffffff");
        m.emissiveIntensity = 1;
        m.color.set("#000000");
        m.roughness = 0.35;
        m.toneMapped = false;
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.position.sub(box.getCenter(new THREE.Vector3()));
    const group = new THREE.Group();
    group.add(clone);
    const k = 3.4 / Math.max(size.x, size.y, size.z);
    group.scale.setScalar(k);
    return { obj: group, bottom: -(size.y * k) / 2 };
  }, [scene]);

  useFrame((state, dt) => {
    const g = intro.current;
    if (!g) return;
    const sp = springs.current;
    sp.s.target = 1;
    sp.r.target = 0;
    g.scale.setScalar(sp.s.step(dt));
    g.rotation.y = sp.r.step(dt);
    // gentle float; it calms down while inspecting a detail
    const calm = macro ? 0.2 : 1;
    g.position.y = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.9) * 0.045 * calm;
  });

  // double-click / double-tap anywhere on the phone zooms to exactly that spot; the macro button does it with a single tap
  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    focus.current.point.copy(e.point);
    focus.current.active = true;
    focus.current.steer = true;
    onPick();
  };

  return (
    <>
      <group ref={intro}>
        <primitive object={obj} onDoubleClick={pick} onClick={macro ? pick : undefined} />
      </group>
      <Shadow y={bottom - 0.12} />
    </>
  );
}

/** studio lights: a key spot that follows the pointer, two orbiting rim lights and slowly drifting reflections */
function Lights({ reduced }: { reduced: boolean }) {
  const spot = useRef<THREE.SpotLight>(null);
  const rimA = useRef<THREE.DirectionalLight>(null);
  const rimB = useRef<THREE.DirectionalLight>(null);
  const sm = useRef({ x: 0, y: 0 });
  useFrame((state, dt) => {
    const t = reduced ? 0 : state.clock.elapsedTime;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 5);
    sm.current.x += (state.pointer.x - sm.current.x) * k;
    sm.current.y += (state.pointer.y - sm.current.y) * k;
    spot.current?.position.set(sm.current.x * 4 + 1, 4 + sm.current.y * 1.4, 4.5);
    rimA.current?.position.set(-4 + Math.sin(t * 0.35) * 1.6, 2 + Math.sin(t * 0.25), -4);
    rimB.current?.position.set(4 + Math.cos(t * 0.3) * 1.6, 0.5, -4);
    state.scene.environmentRotation.y = reduced ? 0 : t * 0.06 + sm.current.x * 0.3;
  });
  return (
    <>
      <directionalLight position={[2, 3, 4]} intensity={0.8} />
      <spotLight ref={spot} position={[1, 4, 4.5]} angle={0.5} penumbra={1} intensity={30} />
      <directionalLight ref={rimA} position={[-4, 2, -4]} intensity={1.8} color="#c4d4ff" />
      <directionalLight ref={rimB} position={[4, 0.5, -4]} intensity={1.4} color="#ffe8d2" />
    </>
  );
}

/** moves the orbit target / camera distance towards the focused detail (or back to the full phone) with a soft ease */
function Inspector({ focus }: { focus: React.MutableRefObject<Focus> }) {
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const camera = useThree((s) => s.camera);
  const origin = useRef(new THREE.Vector3());
  const dir = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const f = focus.current;
    if (!controls || !f.steer) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 5);
    const goal = f.active ? f.point : origin.current;
    const dist = f.active ? MACRO_DIST : BASE_DIST;
    controls.target.lerp(goal, k);
    dir.current.subVectors(camera.position, controls.target);
    const len = dir.current.length() || 1;
    dir.current.normalize();
    camera.position.copy(controls.target).addScaledVector(dir.current, len + (dist - len) * k);
    // arrived: hand control back to the person (wheel / pinch zoom and orbit are free again)
    if (controls.target.distanceTo(goal) < 0.01 && Math.abs(len - dist) < 0.05) f.steer = false;
  });
  return null;
}

export default function PhoneViewer({ url, expanded = false, onToggle }: { url: string; expanded?: boolean; onToggle?: () => void }) {
  const { active, progress } = useProgress();
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [macro, setMacro] = useState(false);
  const focus = useRef<Focus>({ point: new THREE.Vector3(), active: false, steer: false });

  const toggleMacro = () => {
    const next = !macro;
    setMacro(next);
    if (!next) {
      focus.current.active = false;
      focus.current.steer = true; // fly back to the full phone
    }
  };

  return (
    <div className={macro ? "viewer is-macro" : "viewer"}>
      <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0, BASE_DIST], fov: 30 }} gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <Env />
        <Lights reduced={reduced} />
        <Suspense fallback={null}>
          <Model url={url} focus={focus} macro={macro} reduced={reduced} onPick={() => setMacro(true)} />
        </Suspense>
        <OrbitControls makeDefault enablePan={false} enableZoom={expanded || macro} enableDamping dampingFactor={0.08} autoRotate={!macro && !reduced} autoRotateSpeed={1.4} minDistance={1.4} maxDistance={9} minPolarAngle={1.1} maxPolarAngle={2} />
        <Inspector focus={focus} />
      </Canvas>
      {active && <span className="viewer-loading">در حال بارگذاری مدل سه‌بعدی… {Math.round(progress)}٪</span>}
      <span className="viewer-hint">{macro ? "روی هر بخش ضربه بزنید تا نزدیک‌تر شود" : "برای چرخاندن، گوشی را بکشید؛ برای دیدن جزئیات دوبار ضربه بزنید"}</span>
      <div className="viewer-tools">
        <button className="viewer-chip" onClick={toggleMacro} aria-pressed={macro} aria-label={macro ? "خروج از نمای نزدیک" : "نمای نزدیک برای بررسی جزئیات"}>
          <ZoomIn size={16} />
          <span>{macro ? "نمای کامل" : "نمای نزدیک"}</span>
        </button>
        {onToggle && (
          <button className="viewer-chip" onClick={onToggle} aria-label={expanded ? "بازگشت به مشخصات" : "بزرگ‌نمایی نمای سه‌بعدی"}>
            {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{expanded ? "بازگشت" : "نمای ۳بعدی"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
