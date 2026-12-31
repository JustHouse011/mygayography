import { memo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  PerformanceMonitor,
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
import {
  Studio,
  Rings,
  Glitter,
} from "../../experience/scenes/MetalEnvironment";
import { angles, type View, type book } from "../../config/experience";
import { readRenderer } from "../lab/review/profile";
import { type EditorialMotion } from "./useEditorialScroll";
import { type Chapter } from "./timeline";
import { EditorialProfiler } from "./EditorialProfiler";
import { BookMotionTrails } from "./BookMotionTrails";
import { GlyphGlitter } from "./GlyphGlitter";
import { smooth, type TextMotionStore } from "./useEditorialTextMotion";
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
function Rig({ textMotion: textMotionRef, ...p }: Props) {
  const group = useRef<Group>(null);
  const chromeGroup = useRef<Group>(null);
  const opening = useRef(0);
  const rim = useRef<DirectionalLight>(null);
  const page = useRef(0);
  const first = useRef(true);
  const firstFrame = useRef(true);
  const { camera, viewport, gl, invalidate } = useThree();
  const sample = useRef({ elapsed: 0, frames: 0 });
  useEffect(() => {
    const draw = () => invalidate();
    window.addEventListener("editorial-invalidate", draw);
    gl.domElement.setAttribute("data-editorial-ready", "true");
    gl.domElement.setAttribute(
      "data-renderer",
      JSON.stringify(readRenderer(gl.getContext())),
    );
    return () => window.removeEventListener("editorial-invalidate", draw);
  }, [gl, invalidate]);
  useEffect(() => {
    camera.position.set(0, 0, 8.5);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [p.view, p.reset, camera, invalidate]);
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
    if (firstFrame.current) {
      firstFrame.current = false;
      window.dispatchEvent(new Event("mg-first-3d-frame"));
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
    const assembling =
      p.chapter === "arrival" ? smooth((arrival - 0.06) / 0.28) : 1;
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
    const selected =
      p.chapter === "copy" && p.view !== "three-quarter"
        ? angles[p.view]
        : [pose.rx, pose.ry, pose.rz];
    g.rotation.set(
      damp(
        g.rotation.x,
        selected[0] + tilt * (0.1 + pointerY * 0.05) + (1 - entering) * 0.28,
      ),
      damp(
        g.rotation.y,
        selected[1] + tilt * (-0.24 + pointerX * 0.09) + (1 - entering) * 1.1,
      ),
      damp(g.rotation.z, selected[2] + tilt * 0.12 - (1 - entering) * 0.22),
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
          const point = new Vector3(x, y, z)
            .applyMatrix4(g.matrixWorld)
            .project(camera);
          const sx = ((point.x + 1) * innerWidth) / 2,
            sy = ((1 - point.y) * innerHeight) / 2;
          left = Math.min(left, sx);
          right = Math.max(right, sx);
          top = Math.min(top, sy);
          bottom = Math.max(bottom, sy);
        }
    textMotionRef.current.bookBounds = g.visible
      ? [left, top, right, bottom]
      : [-1, -1, -1, -1];
    if (p.chapter === "arrival" && hover < 0.02 && entering > 0.98)
      cinematic.heroRegion = [left, top, right, bottom];
    const heading = document.getElementById("arrival-title");
    if (heading) {
      heading.dataset.heroReveal = hover > 0.02 ? "active" : "rest";
      heading.style.setProperty("--hero-light", String(hover));
      heading.style.setProperty(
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
    if (chromeGroup.current) {
      const r = chromeGroup.current;
      const choreography: Record<
        Chapter,
        [number, number, number, number, number, number]
      > = {
        arrival: [0, 0, 0, 0, 0, 0],
        story: [pose.x > 0 ? -0.16 : 0.16, 0.06, -0.3, 0.3, -0.5, 0.5],
        human: [-0.06, 0.06, 0.7, 1.0, -0.7, -0.3],
        becoming: [0, 0, -0.6, -0.3, 0.8, 0.4],
        preface: [0.16, -0.05, -0.8, 0.8, 0.4, -0.7],
        author: [-0.26, -0.12, 0.3, -0.6, 0.5, 0.35],
        copy: [0, 0, -0.5, 0.2, 0, 0.2],
      };
      const [x, y, z, rx, ry, rz] = choreography[p.chapter];
      const presence = Math.sin(progress * Math.PI);
      r.scale.setScalar(
        damp(
          r.scale.x,
          (p.chapter === "author" ? 0.42 : pose.rings) *
            (0.2 + assembling * 0.8),
        ),
      );
      r.position.set(
        damp(r.position.x, x * viewport.width + hover * viewport.width * 0.05),
        damp(r.position.y, y * viewport.height + hover * 0.18),
        damp(r.position.z, z - (1 - assembling) * 3),
      );
      r.rotation.set(
        damp(r.rotation.x, rx + (1 - assembling) * 1.1),
        damp(r.rotation.y, ry + presence * 0.3),
        damp(r.rotation.z, rz + hover * 0.2 + presence * 0.12),
      );
      r.children[0]?.children.forEach((mesh, i) => {
        const bases = [
          [0, 0, -1.75],
          [-0.12, 0.15, -1.9],
          [0.3, 0.1, -2.2],
        ];
        const base = bases[i];
        if (!base) return;
        const separation = p.reduced
          ? 0
          : (p.chapter === "becoming"
              ? 0.65
              : p.chapter === "human"
                ? 0.35
                : 0.16) *
              presence +
            (1 - assembling) * 1.4;
        mesh.position.set(
          base[0] + (i - 1) * separation,
          base[1] + Math.sin(i * 2) * separation * 0.65,
          base[2] - i * separation * 0.35,
        );
      });
      gl.domElement.setAttribute("data-scene-progress", progress.toFixed(3));
      gl.domElement.setAttribute(
        "data-lighting-intensity",
        String(rim.current?.intensity ?? 0),
      );
    }
    if (p.chapter !== "copy") {
      const distance =
        (p.chapter === "human"
          ? 8.5 - Math.sin(progress * Math.PI) * 0.75
          : 8.5) +
        (1 - entering) * 1.4;
      camera.position.lerp(
        new Vector3(
          p.reduced ? 0 : Math.sin(progress * Math.PI * 2) * 0.12,
          p.reduced ? 0 : Math.sin(progress * Math.PI) * 0.07,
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
      sample.current = { elapsed: 0, frames: 0 };
    }
  });
  return (
    <>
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
      <group ref={chromeGroup}>
        <Rings
          composition="hero"
          playing={!p.reduced && !p.paused}
          reduced={p.reduced}
        />
      </group>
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
function EditorialCanvas(p: Props) {
  const [lost, setLost] = useState(false);
  const [visible, setVisible] = useState(!document.hidden);
  const [dpr, setDpr] = useState(innerWidth < 700 ? 1 : 1.5);
  const fallback = (
    <div className="ed-static-artwork">
      {p.cover && (
        <img
          src={p.cover.src}
          width={1024}
          height={1536}
          alt="My Gayography — complete approved book cover"
        />
      )}
      <p>3D is unavailable. The complete story remains readable below.</p>
    </div>
  );
  useEffect(() => {
    const handler = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);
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
        dpr={dpr}
        frameloop={
          !visible ? "never" : p.reduced || p.paused ? "demand" : "always"
        }
        camera={{ position: [0, 0, 8.5], fov: 40 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        fallback={fallback}
      >
        <ContextLifecycle onLost={() => setLost(true)} />
        <PerformanceMonitor onDecline={() => setDpr(0.8)} />
        <Rig {...p} />
      </Canvas>
    </Boundary>
  );
}
export default memo(EditorialCanvas);
