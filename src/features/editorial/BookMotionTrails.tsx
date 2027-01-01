import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  Mesh,
  Quaternion,
  ShaderMaterial,
  Vector3,
  Vector2,
  Vector4,
} from "three";
import {
  TransformHistory,
  echoOpacity,
  motionEnergy,
  type Echo,
} from "./cinematic";
import { spectrumGLSL } from "../../experience/materials/spectrum";
import type { TextMotionStore } from "./useEditorialTextMotion";
type Part = { mesh: Mesh; edges: Float32Array };
/** Rounded outlines are extracted from actual board vertices, not a replacement book. */
export function structuralEdges(geometry: BufferGeometry): Float32Array {
  if (geometry.type === "CylinderGeometry") return new Float32Array();
  const position = geometry.getAttribute("position");
  const unique = new Map<string, [number, number]>();
  let front = -Infinity,
    back = Infinity;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    unique.set(`${x.toFixed(5)},${y.toFixed(5)}`, [x, y]);
    front = Math.max(front, z);
    back = Math.min(back, z);
  }
  const points = [...unique.values()].sort(
    (a, b) => a[0] - b[0] || a[1] - b[1],
  );
  const cross = (a: number[], b: number[], c: number[]) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const lower: [number, number][] = [],
    upper: [number, number][] = [];
  for (const p of points) {
    while (lower.length > 1 && cross(lower.at(-2)!, lower.at(-1)!, p) <= 0)
      lower.pop();
    lower.push(p);
  }
  for (const p of [...points].reverse()) {
    while (upper.length > 1 && cross(upper.at(-2)!, upper.at(-1)!, p) <= 0)
      upper.pop();
    upper.push(p);
  }
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  const lines: number[] = [];
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i],
      b = hull[(i + 1) % hull.length];
    for (const z of [back, front]) lines.push(a[0], a[1], z, b[0], b[1], z);
    if (i % Math.max(1, Math.floor(hull.length / 4)) === 0)
      lines.push(a[0], a[1], back, a[0], a[1], front);
  }
  return new Float32Array(lines);
}
const vertex = `attribute float opacity;varying float alpha;varying float accent;varying float hue;void main(){alpha=opacity;float edge=float(gl_VertexID/2);accent=step(.75,fract(edge*.618));hue=fract(edge*.137);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment = `precision highp float;${spectrumGLSL}uniform vec4 bookBounds;uniform vec2 screen;uniform float dpr;uniform float ribbon;varying float alpha;varying float accent;varying float hue;void main(){vec2 pixel=vec2(gl_FragCoord.x/dpr,screen.y-gl_FragCoord.y/dpr);if(pixel.x>bookBounds.x&&pixel.x<bookBounds.z&&pixel.y>bookBounds.y&&pixel.y<bookBounds.w)discard;if(alpha<.003)discard;vec3 silver=vec3(.86,.88,.91);float c=accent*(.8+.2*ribbon);gl_FragColor=vec4(mix(silver,pride(hue),c),min(1.,alpha*(1.+c*1.6)));}`;
const pointVertex = `attribute float opacity;varying float alpha;varying float accent;varying float hue;void main(){alpha=opacity;float id=float(gl_VertexID);accent=step(.75,fract(id*.618));hue=fract(id*.137);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(17./max(2.,-p.z),1.2,3.8);}`;
const pointFragment = `precision highp float;${spectrumGLSL}uniform vec4 bookBounds;uniform vec2 screen;uniform float dpr;varying float alpha;varying float accent;varying float hue;void main(){vec2 pixel=vec2(gl_FragCoord.x/dpr,screen.y-gl_FragCoord.y/dpr);if(pixel.x>bookBounds.x&&pixel.x<bookBounds.z&&pixel.y>bookBounds.y&&pixel.y<bookBounds.w)discard;vec2 p=abs(gl_PointCoord-.5);float core=1.-smoothstep(.18,.46,p.x+p.y);float halo=exp(-dot(p,p)*16.)*.12;gl_FragColor=vec4(mix(vec3(.91,.93,.97),pride(hue),accent),(core+halo)*alpha*(1.+accent*.55));}`;
export function BookMotionTrails({
  bookRef,
  store: storeRef,
  opening,
  reduced,
  paused,
}: {
  bookRef: { current: Group | null };
  store: { current: TextMotionStore };
  opening: { current: number };
  reduced: boolean;
  paused: boolean;
}) {
  const { gl } = useThree();
  const last = useRef({
    position: new Vector3(),
    quaternion: new Quaternion(),
    time: 0,
    scroll: 0,
    captured: -1,
    ready: false,
    count: 0,
    scale: 1,
    opening: 0,
  });
  const parts = useRef<Part[]>([]);
  const resources = useMemo(() => {
    const history = new TransformHistory(18, 2200);
    const geometry = new BufferGeometry(),
      wake = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(16000 * 3), 3).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setAttribute(
      "opacity",
      new BufferAttribute(new Float32Array(16000), 1).setUsage(
        DynamicDrawUsage,
      ),
    );
    wake.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(1200 * 3), 3).setUsage(
        DynamicDrawUsage,
      ),
    );
    wake.setAttribute(
      "opacity",
      new BufferAttribute(new Float32Array(1200), 1).setUsage(DynamicDrawUsage),
    );
    const material = new ShaderMaterial({
      uniforms: {
        bookBounds: { value: new Vector4() },
        screen: { value: new Vector2() },
        dpr: { value: 1 },
        ribbon: { value: 0 },
      },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const glitter = new ShaderMaterial({
      uniforms: {
        bookBounds: { value: new Vector4() },
        screen: { value: new Vector2() },
        dpr: { value: 1 },
      },
      vertexShader: pointVertex,
      fragmentShader: pointFragment,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    return {
      history,
      geometry,
      wake,
      material,
      glitter,
      recent: [] as Echo[],
      position: [0, 0, 0] as [number, number, number],
      quaternion: [0, 0, 0, 1] as [number, number, number, number],
      previousPosition: [0, 0, 0] as [number, number, number],
      previousQuaternion: [0, 0, 0, 1] as [number, number, number, number],
      scratch: new Float32Array(2200 * 3),
      previousVertices: new Float32Array(2200 * 3),
      point: new Vector3(),
    };
  }, []);
  useEffect(
    () => () => {
      resources.geometry.dispose();
      resources.wake.dispose();
      resources.material.dispose();
      resources.glitter.dispose();
      resources.history.clear();
      parts.current = [];
    },
    [resources],
  );
  useFrame((state, delta) => {
    const book = bookRef.current;
    if (!book) return;
    const now = state.clock.elapsedTime;
    const previous = last.current;
    const motion = storeRef.current.cinematic;
    const disable = reduced || paused || delta > 12 || document.hidden;
    if (disable) {
      resources.history.clear();
      resources.geometry.setDrawRange(0, 0);
      resources.wake.setDrawRange(0, 0);
      previous.ready = false;
      resources.recent.length = 0;
      if (motion.echoes !== 0) {
        motion.echoes = 0;
        gl.domElement.setAttribute("data-trail-echoes", "0");
      }
      return;
    }
    book.updateWorldMatrix(true, true);
    if (!parts.current.length)
      book.traverse((object) => {
        if (
          object instanceof Mesh &&
          object.geometry.type !== "PlaneGeometry" &&
          object.geometry.getAttribute("position")
        ) {
          parts.current.push({
            mesh: object,
            edges: structuralEdges(object.geometry),
          });
        }
      });
    const dt = Math.max(0.001, now - previous.time);
    const linear = previous.ready
      ? book.position.distanceTo(previous.position) / dt
      : 0;
    const angular = previous.ready
      ? book.quaternion.angleTo(previous.quaternion) / dt
      : 0;
    const scroll = storeRef.current.scrollY ?? window.scrollY;
    const velocity = previous.ready ? (scroll - previous.scroll) / dt : 0;
    motion.scrollVelocity +=
      (velocity - motion.scrollVelocity) * (1 - Math.exp(-10 * dt));
    motion.direction =
      Math.abs(velocity) > 2 ? Math.sign(velocity) : motion.direction;
    motion.linearVelocity = linear;
    motion.angularVelocity = angular;
    const energy = motionEnergy(linear, angular, motion.scrollVelocity);
    const capture = energy > 0.025 && now - previous.captured > 0.065;
    // Cache the last rendered structure, including rest, so low-frame-rate jumps
    // still leave the actual preceding orientation rather than a settled duplicate.
    if (
      capture &&
      previous.ready &&
      previous.count &&
      previous.time > previous.captured + 0.001
    ) {
      previous.position.toArray(resources.previousPosition);
      previous.quaternion.toArray(resources.previousQuaternion);
      resources.history.push(
        previous.time,
        resources.previousPosition,
        resources.previousQuaternion,
        previous.scale,
        previous.opening,
        Math.max(0.42, energy),
        resources.previousVertices,
        previous.count,
      );
    }
    let count = 0;
    for (const part of parts.current) {
      if (!part.mesh.visible) continue;
      for (let i = 0; i < part.edges.length && count < 2200; i += 3) {
        resources.point
          .fromArray(part.edges, i)
          .applyMatrix4(part.mesh.matrixWorld)
          .toArray(resources.scratch, count * 3);
        count++;
      }
    }
    if (capture) {
      resources.history.push(
        now,
        resources.position,
        resources.quaternion,
        book.scale.x,
        opening.current,
        Math.max(0.42, energy),
        resources.scratch,
        count,
      );
      previous.captured = now;
    }
    for (let i = 0; i < count * 3; i++)
      resources.previousVertices[i] = resources.scratch[i];
    previous.count = count;
    previous.scale = book.scale.x;
    previous.opening = opening.current;
    previous.position.copy(book.position);
    previous.quaternion.copy(book.quaternion);
    previous.time = now;
    previous.scroll = scroll;
    previous.ready = true;
    const mobile = innerWidth < 700,
      adaptive = gl.getPixelRatio() < 1;
    motion.quality = adaptive
      ? "adaptive"
      : mobile
        ? "mobile"
        : gl.getPixelRatio() > 1.25
          ? "rich"
          : "standard";
    const limit = adaptive
      ? mobile
        ? 2
        : 3
      : mobile
        ? 3
        : gl.getPixelRatio() > 1.25
          ? 7
          : 5;
    const lifetime = Math.max(1.2, Math.min(3, delta * 3));
    const recent = resources.history.recentInto(
      now,
      lifetime,
      resources.recent,
    );
    let vertices = 0,
      particles = 0,
      echoes = 0;
    const position = resources.geometry.getAttribute(
        "position",
      ) as BufferAttribute,
      opacity = resources.geometry.getAttribute("opacity") as BufferAttribute;
    const wakePosition = resources.wake.getAttribute(
        "position",
      ) as BufferAttribute,
      wakeAlpha = resources.wake.getAttribute("opacity") as BufferAttribute;
    book.position.toArray(resources.position);
    book.quaternion.toArray(resources.quaternion);
    const displayCount = Math.min(limit, recent.length);
    for (let n = 0; n < displayCount; n++) {
      const record =
        recent[
          Math.min(
            recent.length - 1,
            Math.floor(((n + 1) * recent.length) / (displayCount + 1)),
          )
        ];
      if (!record) continue;
      const age = now - record.time,
        alpha = echoOpacity(age, record.strength, lifetime);
      if (alpha < 0.005) continue;
      echoes++;
      for (let i = 0; i < record.count && vertices < 16000; i++, vertices++) {
        position.setXYZ(
          vertices,
          record.vertices[i * 3],
          record.vertices[i * 3 + 1],
          record.vertices[i * 3 + 2],
        );
        opacity.setX(vertices, alpha);
        if (i % 3 === 0 && particles < 1200) {
          const seed = ((i * 16807 + n * 101) % 997) / 997;
          wakePosition.setXYZ(
            particles,
            record.vertices[i * 3] + Math.sin(seed * 23 + age) * age * 0.12,
            record.vertices[i * 3 + 1] + age * (seed - 0.5) * 0.23,
            record.vertices[i * 3 + 2] + age * 0.06,
          );
          wakeAlpha.setX(particles, alpha * (0.6 + seed));
          particles++;
        }
      }
    }
    // Two fine structural streaks join matching historical edge positions.
    for (let n = 1; n < Math.min(recent.length, displayCount + 1); n++) {
      const a = recent[n - 1],
        b = recent[n];
      const opacityValue =
        echoOpacity(now - b.time, b.strength, lifetime) * 0.3;
      if (opacityValue < 0.003) continue;
      for (let edge = 0; edge < 2; edge++) {
        const index =
          edge === 0 ? 0 : Math.floor(Math.min(a.count, b.count) / 4);
        for (let endpoint = 0; endpoint < 2; endpoint++) {
          const record = endpoint === 0 ? a : b;
          if (vertices >= 16000) break;
          position.setXYZ(
            vertices,
            record.vertices[index * 3],
            record.vertices[index * 3 + 1],
            record.vertices[index * 3 + 2],
          );
          opacity.setX(vertices, opacityValue);
          vertices++;
        }
      }
    }
    const bounds = storeRef.current.bookBounds;
    const x = bounds?.[0] ?? -1,
      y = bounds?.[1] ?? -1,
      right = bounds?.[2] ?? -1,
      bottom = bounds?.[3] ?? -1,
      pixelRatio = gl.getPixelRatio();
    resources.material.uniforms.bookBounds.value.set(x, y, right, bottom);
    resources.glitter.uniforms.bookBounds.value.set(x, y, right, bottom);
    resources.material.uniforms.screen.value.set(innerWidth, innerHeight);
    resources.glitter.uniforms.screen.value.set(innerWidth, innerHeight);
    resources.material.uniforms.dpr.value = pixelRatio;
    resources.glitter.uniforms.dpr.value = pixelRatio;
    resources.material.uniforms.ribbon.value = Math.min(
      1,
      Math.abs(motion.scrollVelocity) / 1800,
    );
    resources.geometry.setDrawRange(0, vertices - (vertices % 2));
    resources.wake.setDrawRange(0, particles);
    if (vertices) {
      position.needsUpdate = true;
      opacity.needsUpdate = true;
    }
    if (particles) {
      wakePosition.needsUpdate = true;
      wakeAlpha.needsUpdate = true;
    }
    if (motion.echoes !== echoes) {
      motion.echoes = echoes;
      gl.domElement.dataset.trailEchoes = String(echoes);
    }
  });
  return (
    <>
      <lineSegments
        geometry={resources.geometry}
        material={resources.material}
        frustumCulled={false}
      />
      <points
        geometry={resources.wake}
        material={resources.glitter}
        frustumCulled={false}
      />
    </>
  );
}
