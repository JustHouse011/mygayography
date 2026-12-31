import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  ShaderMaterial,
  Vector2,
} from "three";
import type { TextMotionStore } from "./useEditorialTextMotion";
const corners = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 0],
  [0, 1],
  [1, 1],
] as const;

/** Same mobile reading gradient, below glyph particles in the existing canvas.
 * Moving this shield into the ordered render preserves contrast without hiding
 * the signature typography effect behind an opaque DOM ancestor. */
export function ReadingShield({
  store,
}: {
  store: { current: TextMotionStore };
}) {
  const { gl } = useThree();
  const last = useRef<{
    rects: TextMotionStore["readingShields"];
    width: number;
    height: number;
  }>({ rects: undefined, width: 0, height: 0 });
  const resources = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(6 * 6 * 3), 3).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setAttribute(
      "band",
      new BufferAttribute(new Float32Array(6 * 6 * 2), 2).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setDrawRange(0, 0);
    const material = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { resolution: { value: new Vector2() } },
      vertexShader: `attribute vec2 band; uniform vec2 resolution; varying vec2 edge;
        void main(){edge=vec2(position.y-band.x,band.y-position.y);gl_Position=vec4(position.x/resolution.x*2.-1.,1.-position.y/resolution.y*2.,0.,1.);}`,
      fragmentShader: `precision highp float;varying vec2 edge;
        void main(){float a=min(clamp(edge.x/35.,0.,1.),clamp(edge.y/30.,0.,1.));gl_FragColor=vec4(vec3(5./255.),a);}`,
    });
    return { geometry, material };
  }, []);
  useEffect(() => {
    const preview = document.querySelector<HTMLElement>(".editorial-preview");
    if (preview) preview.dataset.readingShield = "webgl";
    return () => {
      if (preview) delete preview.dataset.readingShield;
      resources.geometry.dispose();
      resources.material.dispose();
    };
  }, [resources]);
  useFrame(() => {
    const rects = store.current.readingShields;
    if (
      last.current.rects === rects &&
      last.current.width === innerWidth &&
      last.current.height === innerHeight
    )
      return;
    last.current = { rects, width: innerWidth, height: innerHeight };
    const position = resources.geometry.getAttribute(
      "position",
    ) as BufferAttribute;
    const band = resources.geometry.getAttribute("band") as BufferAttribute;
    let index = 0;
    for (let r = 0; r < Math.min(6, rects?.length ?? 0); r++) {
      const [left, top, right, bottom] = rects![r];
      for (const [u, v] of corners) {
        const x = left + (right - left) * u,
          y = top + (bottom - top) * v;
        position.setXYZ(index, x, y, 0);
        band.setXY(index, top, bottom);
        index++;
      }
    }
    resources.geometry.setDrawRange(0, index);
    if (index) {
      position.needsUpdate = true;
      band.needsUpdate = true;
    }
    resources.material.uniforms.resolution.value.set(innerWidth, innerHeight);
    gl.domElement.setAttribute("data-reading-shields", String(index / 6));
  });
  return (
    <mesh
      geometry={resources.geometry}
      material={resources.material}
      frustumCulled={false}
      renderOrder={19}
    />
  );
}
