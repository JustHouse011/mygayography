import {
  memo,
  Component,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
  PerformanceMonitor,
} from "@react-three/drei";
import { Vector3 } from "three";
import {
  type Composition,
  type View,
  type book,
} from "../../config/experience";
import FrameProfiler from "../review/FrameProfiler";
import { type ProfileRequest } from "../../features/lab/review/profile";
import { type ReviewMotion } from "../../features/lab/review/useReviewPlayback";
import Book from "../geometry/Book";
import { Studio, Rings, Glitter } from "../scenes/MetalEnvironment";
export type Props = {
  review?: ReviewMotion;
  profileRequest?: ProfileRequest | null;
  resetKey: number;
  quality: "adaptive" | "detail";
  view: View;
  composition: Composition;
  playing: boolean;
  reduced: boolean;
  light: number;
  zoom: number;
  cover: HTMLImageElement | null;
  portrait: HTMLImageElement | null;
  back: HTMLImageElement | null;
  spine: HTMLImageElement | null;
  dimensions: typeof book;
};
export class Boundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function StaticArtwork({
  cover,
  portrait,
  composition,
}: Pick<Props, "cover" | "portrait" | "composition">) {
  const image = composition === "portrait" ? portrait : cover;
  return (
    <div className="fallback" data-testid="webgl-fallback">
      {image ? (
        <img
          className="static-artwork"
          src={image.src}
          alt={
            composition === "portrait"
              ? "Thami Dish in chainmail, smiling playfully, with photographed chrome hoops"
              : "My Gayography — complete approved front cover by Thami Dish"
          }
        />
      ) : (
        <div className="static-book">
          <span>THAMI DISH</span>
          <i>My Gayography</i>
        </div>
      )}
      <p>
        3D unavailable. The approved artwork and laboratory controls remain
        accessible.
      </p>
    </div>
  );
}
function Lifecycle({ onLost }: { onLost: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    Object.assign(gl.info, { autoReset: false });
    const lost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      Object.assign(gl.info, { autoReset: true });
      gl.domElement.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, onLost]);
  return null;
}
function CameraRig(p: Props) {
  const { camera, size, invalidate, gl } = useThree();
  const target = useRef(new Vector3(0, 0, 8));
  const moving = useRef(true);
  const sample = useRef({ frames: 0, elapsed: 0 });
  useEffect(() => {
    const mobile = size.width < 650;
    const distance =
      p.composition === "inspection"
        ? 6.7
        : p.composition === "portrait"
          ? 8.8
          : p.composition === "geography"
            ? 10
            : 8.1;
    target.current.set(
      0,
      p.composition === "exhibition" ? 0.25 : 0,
      (mobile ? distance * 1.23 : distance) / p.zoom,
    );
    moving.current = true;
    gl.domElement.setAttribute("data-settled", "false");
    invalidate();
  }, [
    p.composition,
    p.view,
    p.zoom,
    p.resetKey,
    size.width,
    camera,
    invalidate,
    gl,
  ]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1);
    gl.domElement.setAttribute(
      "data-camera",
      JSON.stringify(camera.position.toArray()),
    );
    if (moving.current) {
      if (p.reduced) camera.position.copy(target.current);
      else camera.position.lerp(target.current, 1 - Math.exp(-5 * dt));
      camera.lookAt(0, 0, 0);
      if (camera.position.distanceTo(target.current) < 0.002) {
        moving.current = false;
        gl.domElement.setAttribute("data-settled", "true");
      } else invalidate();
    }
    if (p.review?.enabled && p.playing && !p.reduced && !moving.current) {
      const t = p.review.time.current;
      const x = Math.sin(t * 0.13) * 0.26;
      const y = Math.sin(t * 0.11) * 0.07;
      camera.position.lerp(
        new Vector3(
          target.current.x + x,
          target.current.y + y,
          target.current.z + Math.sin(t * 0.09) * 0.12,
        ),
        1 - Math.exp(-3 * dt),
      );
      camera.lookAt(0, 0, 0);
    }
    sample.current.frames++;
    sample.current.elapsed += delta;
    if (sample.current.elapsed >= 2) {
      const metrics = {
        fps: Number(
          (sample.current.frames / sample.current.elapsed).toFixed(1),
        ),
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        textures: gl.info.memory.textures,
        dpr: gl.getPixelRatio(),
        composition: p.composition,
        mode: p.playing ? "animated" : "on-demand",
      };
      gl.domElement.setAttribute("data-metrics", JSON.stringify(metrics));
      gl.domElement.dispatchEvent(
        new CustomEvent("lab-metrics", { detail: metrics, bubbles: true }),
      );
      sample.current = { frames: 0, elapsed: 0 };
    }
    gl.info.reset();
  });
  return null;
}
function Scene(p: Props) {
  const { gl } = useThree();
  useEffect(() => {
    gl.domElement.setAttribute("data-ready", "true");
    gl.domElement.setAttribute("data-composition", p.composition);
    return () => {
      gl.domElement.removeAttribute("data-ready");
    };
  }, [gl, p.composition]);
  return (
    <>
      <CameraRig {...p} />
      <FrameProfiler
        request={p.profileRequest ?? null}
        contextKey={`${p.composition}-${p.view}-${p.quality}-${p.playing}-${p.reduced}-${p.review?.enabled}`}
      />
      <Studio light={p.light} inspection={p.composition === "inspection"} />
      <Book {...p} />
      <Rings
        composition={p.composition}
        playing={p.playing}
        reduced={p.reduced}
        light={p.light}
        review={p.review}
      />
      <Glitter
        playing={p.playing}
        visible={
          p.composition !== "inspection" && p.composition !== "exhibition"
        }
      />
      {p.composition === "exhibition" && (
        <>
          <mesh position={[0, -1.64, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[18, 18]} />
            <meshStandardMaterial
              color="#020202"
              metalness={0.98}
              roughness={0.25}
              envMapIntensity={0.18}
              depthWrite={false}
            />
          </mesh>
          <group position={[0, -3.28, 0]} scale={[1, -1, 1]}>
            <Book {...p} reflection />
          </group>
          <ContactShadows
            position={[0, -1.625, 0]}
            opacity={0.45}
            scale={8}
            blur={2}
            far={4}
            frames={1}
            resolution={128}
          />
        </>
      )}
      <OrbitControls
        key={`${p.composition}-${p.view}-${p.zoom}-${p.resetKey}`}
        enablePan={false}
        enableZoom={false}
        enableDamping={!p.reduced}
        dampingFactor={0.09}
        minPolarAngle={0.65}
        maxPolarAngle={2.45}
      />
    </>
  );
}
function Experience(p: Props) {
  const [lost, setLost] = useState(false);
  const [visible, setVisible] = useState(!document.hidden);
  const [dpr, setDpr] = useState(window.innerWidth < 650 ? 1 : 1.5);
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const fallback = <StaticArtwork {...p} />;
  if (lost)
    return (
      <div className="recovery">
        {fallback}
        <button onClick={() => setLost(false)}>Restore 3D view</button>
      </div>
    );
  return (
    <Boundary fallback={fallback}>
      <Canvas
        dpr={
          p.quality === "detail" ? (window.innerWidth < 650 ? 1.5 : 1.75) : dpr
        }
        frameloop={
          !visible
            ? "never"
            : p.playing || p.profileRequest
              ? "always"
              : "demand"
        }
        camera={{ position: [0, 0, 8.1], fov: 42 }}
        fallback={fallback}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDpr(0.8);
          }}
          onFallback={() => setDpr(0.8)}
        />
        <Lifecycle onLost={() => setLost(true)} />
        <Scene {...p} />
      </Canvas>
    </Boundary>
  );
}

export default memo(Experience);
