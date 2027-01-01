import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
} from "@react-three/drei";
import {
  Group,
  MathUtils,
  Vector3,
  Mesh,
  MeshBasicMaterial,
  type DirectionalLight,
} from "three";
import { Boundary } from "../../experience/canvas/Experience";
import Book from "../../experience/geometry/Book";
import { Studio, Glitter } from "../../experience/scenes/MetalEnvironment";
import { angles, type View, type book } from "../../config/experience";
import { readRenderer } from "../lab/review/profile";
import { type EditorialMotion } from "./useEditorialScroll";
import { type Chapter } from "./timeline";
import { EditorialProfiler } from "./EditorialProfiler";
import { BookMotionTrails } from "./BookMotionTrails";
import { GlyphGlitter } from "./GlyphGlitter";
import { smooth, type TextMotionStore } from "./useEditorialTextMotion";
import StaticArtworkFallback from "./StaticArtworkFallback";
type Props = {
  textMotion: { current: TextMotionStore };
  motion: { current: EditorialMotion };
  chapter: Chapter;
  reduced: boolean;
  cover: HTMLImageElement | null;
  back?: HTMLImageElement | null;
  spine?: HTMLImageElement | null;
  dimensions: typeof book;
  view: View;
  reset: number;
  interactive: boolean;
  paused: boolean;
};
const chapterDistances: Record<Chapter, number> = {
  arrival: 8.5,
  story: 7.9,
  human: 7.15,
  becoming: 7.75,
  preface: 6.7,
  author: 8.2,
  copy: 7.2,
};
function Rig({ textMotion: textMotionRef, ...p }: Props) {
  const group = useRef<Group>(null);
  const opening = useRef(0);
  const rim = useRef<DirectionalLight>(null);
  const page = useRef(0);
  const first = useRef(true);
  const particleRef = useRef<Group>(null);
  const particles = useMemo(() => {
    let seed = 73;
    const count = innerWidth < 700 ? 260 : 520;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < positions.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      positions[i] = (seed / 4294967296 - 0.5) * (i % 3 === 2 ? 18 : 24);
    }
    return positions;
  }, []);
  const { camera, viewport, gl, scene, invalidate } = useThree();
  const sample = useRef({ elapsed: 0, frames: 0 });
  const cameraTarget = useMemo(() => new Vector3(), []);
  const boundsPoint = useMemo(() => new Vector3(), []);
  const heading = useRef<HTMLElement | null>(null);
  useEffect(() => {
    heading.current = document.getElementById("arrival-title");
    gl.domElement.setAttribute(
      "data-renderer",
      JSON.stringify(readRenderer(gl.getContext())),
    );
  }, [gl]);
  useEffect(() => {
    const store = textMotionRef.current;
    store.ready = !p.reduced;
    return () => {
      store.ready = false;
    };
  }, [p.reduced, textMotionRef]);
  useEffect(() => {
    camera.position.set(0, 0, 8.5);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [p.view, p.reset, camera, invalidate]);
  useEffect(() => {
    if (!p.cover) return;
    let active = true;
    let frame = 0;
    try {
      void gl.compileAsync(scene, camera).catch((error: unknown) => {
        if (active)
          console.error("Unable to compile the hero shaders.", error);
      });
      frame = window.requestAnimationFrame(() => {
        if (!active) return;
        try {
          gl.render(scene, camera);
          gl.domElement.setAttribute("data-editorial-ready", "true");
          window.dispatchEvent(new Event("mg-first-3d-frame"));
        } catch (error) {
          console.error("Unable to render the hero warm-up frame.", error);
          window.dispatchEvent(new Event("mg-webgl-failed"));
        }
      });
    } catch (error) {
      console.error("Unable to prepare the hero scene.", error);
      window.dispatchEvent(new Event("mg-webgl-failed"));
      return () => {
        active = false;
      };
    }
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [camera, gl, p.cover, scene]);
  useEffect(() => {
    let textured = false;
    group.current?.traverse((object) => {
      if (object instanceof Mesh) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        if (
          materials.some(
            (m) =>
              m instanceof MeshBasicMaterial &&
              m.map?.image === p.cover &&
              !m.wireframe &&
              m.opacity === 1,
          )
        )
          textured = true;
      }
    });
    gl.domElement.setAttribute("data-primary-textured", String(textured));
  }, [p.cover, gl]);
  useFrame((state, delta) => {
    if (particleRef.current) {
      particleRef.current.rotation.y +=
        Math.min(delta, 0.05) * (p.reduced ? 0 : 0.006);
      particleRef.current.rotation.x =
        Math.sin(state.clock.elapsedTime * 0.08) * 0.015;
    }
    const g = group.current;
    if (!g) return;
    const pose = p.motion.current.pose;
    const cinematic = textMotionRef.current.cinematic;
    if (
      textMotionRef.current.ready &&
      textMotionRef.current.revision > 0 &&
      gl.domElement.getAttribute("data-cover") === "ready"
    )
      cinematic.preparedFrames = Math.min(2, cinematic.preparedFrames + 1);
    const hoverTarget = p.chapter === "arrival" ? cinematic.heroTarget : 0;
    cinematic.heroHover = p.reduced
      ? hoverTarget
      : MathUtils.damp(
          cinematic.heroHover,
          hoverTarget,
          5,
          Math.min(delta, 0.2),
        );
    const hover = cinematic.heroHover;
    const arrival = p.reduced ? 1 : cinematic.arrival;
    const entering =
      p.chapter === "arrival" ? smooth((arrival - 0.37) / 0.38) : 1;
    const progress = p.motion.current.progress;
    cinematic.sceneProgress = progress;
    g.visible = entering > 0.002;
    gl.domElement.setAttribute("data-arrival-progress", arrival.toFixed(3));
    const tilt = p.reduced ? 0 : hover;
    const pointer = textMotionRef.current.pointer;
    const pointerX = MathUtils.clamp((pointer.x / innerWidth) * 2 - 1, -1, 1),
      pointerY = MathUtils.clamp((pointer.y / innerHeight) * 2 - 1, -1, 1);
    const copyTravel =
      p.chapter === "copy" && innerWidth < 700 && !p.interactive
        ? Math.max(
            0,
            (p.motion.current.scroll - p.motion.current.copyTop) / innerHeight,
          )
        : 0;
    const dt = Math.min(delta, 1);
    const instant = p.reduced || first.current;
    const damp = (from: number, to: number) =>
      instant ? to : MathUtils.damp(from, to, 7, dt);
    g.position.set(
      damp(
        g.position.x,
        (pose.x +
          hover * (innerWidth < 700 ? 0.4 : 0.31) +
          (1 - entering) * 0.22) *
          viewport.width,
      ),
      damp(
        g.position.y,
        (pose.y + copyTravel + hover * 0.06 - (1 - entering) * 0.5) *
          viewport.height +
          (!p.reduced && !p.paused
            ? Math.sin(state.clock.elapsedTime * 0.42) * 0.03
            : 0),
      ),
      damp(g.position.z, pose.z + tilt * 0.48 - (1 - entering) * 2.2),
    );
    g.scale.setScalar(damp(g.scale.x, pose.scale * (0.72 + entering * 0.28)));
    let targetRx = pose.rx;
    let targetRy = pose.ry;
    let targetRz = pose.rz;
    if (p.chapter === "copy" && p.view !== "three-quarter") {
      const selected = angles[p.view];
      targetRx = selected[0];
      targetRy = selected[1];
      targetRz = selected[2];
    }
    g.rotation.set(
      damp(
        g.rotation.x,
        targetRx + tilt * (0.1 + pointerY * 0.05) + (1 - entering) * 0.28,
      ),
      damp(
        g.rotation.y,
        targetRy + tilt * (-0.24 + pointerX * 0.09) + (1 - entering) * 1.1,
      ),
      damp(g.rotation.z, targetRz + tilt * 0.12 - (1 - entering) * 0.22),
    );
    g.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity;
    for (const x of [-p.dimensions.width / 2, p.dimensions.width / 2])
      for (const y of [-p.dimensions.height / 2, p.dimensions.height / 2])
        for (const z of [-p.dimensions.depth / 2, p.dimensions.depth / 2]) {
          const point = boundsPoint
            .set(x, y, z)
            .applyMatrix4(g.matrixWorld)
            .project(camera);
          const sx = ((point.x + 1) * innerWidth) / 2,
            sy = ((1 - point.y) * innerHeight) / 2;
          left = Math.min(left, sx);
          right = Math.max(right, sx);
          top = Math.min(top, sy);
          bottom = Math.max(bottom, sy);
        }
    const bookBounds = (textMotionRef.current.bookBounds ??= [-1, -1, -1, -1]);
    bookBounds[0] = g.visible ? left : -1;
    bookBounds[1] = g.visible ? top : -1;
    bookBounds[2] = g.visible ? right : -1;
    bookBounds[3] = g.visible ? bottom : -1;
    if (p.chapter === "arrival" && hover < 0.02 && entering > 0.98) {
      if (cinematic.heroRegion) {
        cinematic.heroRegion[0] = left;
        cinematic.heroRegion[1] = top;
        cinematic.heroRegion[2] = right;
        cinematic.heroRegion[3] = bottom;
      } else {
        cinematic.heroRegion = [left, top, right, bottom];
      }
    }
    if (heading.current) {
      heading.current.dataset.heroReveal = hover > 0.02 ? "active" : "rest";
      heading.current.style.setProperty("--hero-light", String(hover));
      heading.current.style.setProperty(
        "--hero-sweep",
        String(0.5 + Math.sin(state.clock.elapsedTime * 0.9) * 0.35),
      );
    }
    gl.domElement.setAttribute("data-hero-reveal", hover.toFixed(3));
    gl.domElement.setAttribute(
      "data-hero-region",
      JSON.stringify(cinematic.heroRegion ?? []),
    );
    if (p.reduced) gl.domElement.setAttribute("data-trail-echoes", "0");
    if (rim.current) {
      rim.current.position.set(
        3 + hover * 2 + Math.sin(p.motion.current.scroll * 0.0006),
        3 + hover,
        4,
      );
      rim.current.intensity =
        0.35 +
        hover * 1.1 +
        Math.sin(progress * Math.PI) * 0.65 +
        Math.min(Math.abs(cinematic.scrollVelocity) / 3000, 0.3);
    }

    opening.current = damp(opening.current, pose.open);
    page.current = p.motion.current.page;
    gl.domElement.setAttribute("data-scene-progress", progress.toFixed(3));
    gl.domElement.setAttribute(
      "data-lighting-intensity",
      String(rim.current?.intensity ?? 0),
    );
    if (p.chapter !== "copy") {
      const dolly =
        p.chapter === "preface"
          ? 1.2
          : p.chapter === "human"
            ? 0.65
            : p.chapter === "becoming"
              ? 0.5
              : 0.35;
      const distance =
        chapterDistances[p.chapter] -
        Math.sin(progress * Math.PI) * dolly +
        (1 - entering) * 1.4;
      const orbit = p.reduced ? 0 : Math.sin(progress * Math.PI * 2) * 0.12;
      camera.position.lerp(
        cameraTarget.set(
          orbit * (p.chapter === "author" ? 0.45 : 1),
          p.reduced
            ? 0
            : Math.sin(progress * Math.PI) * 0.07 +
                (p.chapter === "becoming" ? 0.08 : 0),
          distance,
        ),
        instant ? 1 : 1 - Math.exp(-4 * dt),
      );
      camera.lookAt(0, 0, 0);
    }
    if (first.current) {
      first.current = false;
      gl.domElement.setAttribute("data-book-instance", g.uuid);
    }
    gl.domElement.setAttribute("data-editorial-chapter", p.chapter);
    gl.domElement.setAttribute(
      "data-editorial-pose",
      JSON.stringify({
        x: g.position.x,
        y: g.position.y,
        z: g.position.z,
        scale: g.scale.x,
        rx: g.rotation.x,
        ry: g.rotation.y,
        rz: g.rotation.z,
        open: opening.current,
        scroll: p.motion.current.scroll,
      }),
    );
    sample.current.elapsed += delta;
    sample.current.frames++;
    if (sample.current.elapsed >= 2) {
      gl.domElement.setAttribute(
        "data-editorial-metrics",
        JSON.stringify({
          fps: sample.current.frames / sample.current.elapsed,
          drawCalls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          textures: gl.info.memory.textures,
          dpr: gl.getPixelRatio(),
        }),
      );
      sample.current.elapsed = 0;
      sample.current.frames = 0;
    }
  });
  return (
    <>
      <fog attach="fog" args={["#050505", 9, 24]} />
      <points ref={particleRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particles, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.018}
          sizeAttenuation
          transparent
          opacity={0.42}
          depthWrite={false}
          color="#e5e4e2"
        />
      </points>
      {import.meta.env.DEV && <EditorialProfiler />}
      {!p.reduced && <GlyphGlitter store={textMotionRef} reduced={false} />}
      <Studio light={0.6} inspection={p.chapter === "copy"} />
      <group ref={group}>
        <Book
          view="front"
          playing={false}
          reduced={p.reduced}
          composition="hero"
          cover={p.cover}
          back={p.back ?? null}
          spine={p.spine ?? null}
          dimensions={p.dimensions}
          opening={opening}
          page={page}
        />
      </group>
      {!p.reduced && (
        <BookMotionTrails
          bookRef={group}
          store={textMotionRef}
          opening={opening}
          reduced={p.reduced}
          paused={p.paused}
        />
      )}
      <directionalLight
        ref={rim}
        position={[3, 3, 4]}
        intensity={0.25}
        color="#e5e7ee"
      />
      <Glitter
        playing={!p.reduced && !p.paused}
        visible={p.chapter !== "preface" && p.chapter !== "copy"}
      />
      {p.chapter === "copy" && (
        <ContactShadows
          position={[0, -2.3, 0]}
          opacity={0.28}
          scale={12}
          blur={3}
          far={5}
          resolution={128}
          frames={1}
        />
      )}
      <OrbitControls
        key={`${p.view}-${p.reset}`}
        enabled={p.chapter === "copy" && p.interactive}
        enablePan={false}
        enableZoom={false}
        enableDamping={!p.reduced}
      />
    </>
  );
}
function ContextLifecycle({ onLost }: { onLost: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const lost = (e: Event) => {
      e.preventDefault();
      window.dispatchEvent(new Event("mg-webgl-failed"));
      onLost();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  return null;
}
function WebGLFallback({ cover }: { cover: HTMLImageElement | null }) {
  useEffect(() => {
    window.dispatchEvent(new Event("mg-webgl-failed"));
  }, []);
  return <StaticArtworkFallback cover={cover} />;
}
function EditorialCanvas(p: Props) {
  const [lost, setLost] = useState(false);
  const fallback = <WebGLFallback cover={p.cover} />;
  if (lost)
    return (
      <div className="ed-recovery">
        {fallback}
        <button onClick={() => setLost(false)}>Restore book view</button>
      </div>
    );
  return (
    <Boundary fallback={fallback}>
      <Canvas
        dpr={1}
        frameloop="never"
        camera={{ position: [0, 0, 8.5], fov: 40 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        fallback={fallback}
      >
        <ContextLifecycle onLost={() => setLost(true)} />
        <Rig {...p} />
      </Canvas>
    </Boundary>
  );
}
export default memo(EditorialCanvas);
