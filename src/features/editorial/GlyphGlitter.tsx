import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
  Vector2,
  Vector4,
  NormalBlending,
  DynamicDrawUsage,
} from "three";
import type { TextMotionStore } from "./useEditorialTextMotion";
import {
  PRIDE_PARTICLE_SIZE_MULTIPLIER,
  PRIDE_PARTICLE_THRESHOLD,
  flakeGLSL, spectrumGLSL,
} from "../../experience/materials/spectrum";
import { ReadingShield } from "./ReadingShield";
const prideThreshold = PRIDE_PARTICLE_THRESHOLD.toFixed(2);
const prideSizeMultiplier = PRIDE_PARTICLE_SIZE_MULTIPLIER.toFixed(2);
const vertex = `
attribute vec2 home;attribute float phase;attribute float visibility;attribute float seed;attribute float wordGroup;
uniform vec2 resolution;uniform vec2 pointer;uniform float pointerStrength;uniform float time;uniform float pixelRatio;uniform float velocity;uniform float direction;uniform float hero;
varying float opacity;varying float sparkle;varying vec2 screenPosition;varying float accent;varying float hue;varying float flakeSeed;
void main(){
 vec2 delta=home-pointer;float local=(1.-smoothstep(0.,155.,length(delta)))*pointerStrength;
 float stagger=wordGroup*.2;
 float forming=phase<.001?0.:clamp(phase*(1.+stagger)-seed*.1,0.,1.);
 float spread=pow(forming,1.12);float angle=seed*62.83185;
 float resting=1.-smoothstep(.015,.12,phase);
 vec2 flow=vec2(cos(angle),sin(angle));
 vec2 p=home+flow*(spread*(150.+seed*390.)+local*(70.+seed*80.));
 p+=vec2(sin(time*.65+angle),cos(time*.47+angle))*spread*36.;
 p+=flow*resting*(1.+seed*3.)*sin(time*.8+seed*77.);
 p+=vec2(velocity*direction*spread*115.,-spread*(30.+velocity*55.));
 screenPosition=p;gl_Position=vec4(p.x/resolution.x*2.-1.,1.-p.y/resolution.y*2.,0.,1.);
 gl_PointSize=(1.7+seed*1.8+local*.7)*pixelRatio;
 float pick=step(${prideThreshold},fract(seed*13.7)); gl_PointSize*=mix(1.,${prideSizeMultiplier},pick);
 gl_PointSize*=(1.4+2.2*pow(fract(seed*5.3),4.)); flakeSeed=seed;
 float emergence=sin(clamp(phase,0.,1.)*3.14159);
 float restingAlpha=resting*.35;
 float quiet=hero*.24*pow(max(0.,sin(time*.7+seed*191.)),12.);
 opacity=visibility*max(max(emergence,local),max(quiet,restingAlpha*(.68+.32*sin(time*.8+seed*77.))))*(1.-smoothstep(.90,1.,phase));
 accent=step(${prideThreshold},fract(seed*13.7))*max(smoothstep(.02,.35,max(emergence,local)),smoothstep(.015,.2,resting));
 hue=fract(seed*7.31);
 sparkle=.68+.32*sin(seed*137.+time*1.5+velocity);
}`;
const fragment = `precision highp float;${spectrumGLSL}${flakeGLSL}uniform float time;varying float flakeSeed;varying float accent;varying float hue;uniform vec4 bookBounds;varying vec2 screenPosition;varying float opacity;varying float sparkle;
void main(){if(screenPosition.x>bookBounds.x&&screenPosition.x<bookBounds.z&&screenPosition.y>bookBounds.y&&screenPosition.y<bookBounds.w)discard;
if(opacity<.005)discard;vec3 silver=mix(vec3(.73,.77,.82),vec3(1.,.98,.95),sparkle);vec4 f=flake(gl_PointCoord,flakeSeed,time*(.5+flakeSeed),accent>.001?pride(hue):silver);if(f.a<.01)discard;float alpha=max(opacity*(1.+accent*3.),accent*.85);gl_FragColor=vec4(f.rgb,min(1.,alpha)*f.a);}`;
export function GlyphGlitter({
  store,
  reduced,
}: {
  store: { current: TextMotionStore };
  reduced: boolean;
}) {
  const { gl } = useThree();
  const lastCount = useRef(-1);
  const lastPointerStrength = useRef(-1);
  const resources = useMemo(() => {
    const count = innerWidth < 700 ? 9000 : 20000;
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(count * 3), 3),
    );
    geometry.setAttribute(
      "home",
      new BufferAttribute(new Float32Array(count * 2), 2).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setAttribute(
      "phase",
      new BufferAttribute(new Float32Array(count), 1).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setAttribute(
      "visibility",
      new BufferAttribute(new Float32Array(count), 1).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setAttribute(
      "wordGroup",
      new BufferAttribute(new Float32Array(count), 1).setUsage(
        DynamicDrawUsage,
      ),
    );
    geometry.setAttribute(
      "seed",
      new BufferAttribute(
        Float32Array.from(
          { length: count },
          (_, i) => ((i * 2654435761) >>> 0) / 4294967295,
        ),
        1,
      ),
    );
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
      fog: false,
      toneMapped: false,
      uniforms: {
        resolution: { value: new Vector2() },
        velocity: { value: 0 },
        direction: { value: 0 },
        hero: { value: 0 },
        bookBounds: { value: new Vector4(-1, -1, -1, -1) },
        pointer: { value: new Vector2(-1000, -1000) },
        pointerStrength: { value: 0 },
        time: { value: 0 },
        pixelRatio: { value: 1 },
      },
    });
    return { geometry, material, count };
  }, []);
  useEffect(
    () => () => {
      resources.geometry.dispose();
      resources.material.dispose();
    },
    [resources],
  );
  useFrame((state, delta) => {
    const { geometry, material, count } = resources;
    const limit = gl.getPixelRatio() < 1 ? Math.floor(count * 0.35) : count;
    const home = geometry.getAttribute("home") as BufferAttribute;
    const wordGroup = geometry.getAttribute("wordGroup") as BufferAttribute;
    const phase = geometry.getAttribute("phase") as BufferAttribute;
    const visibility = geometry.getAttribute("visibility") as BufferAttribute;
    let index = 0;
    if (!reduced)
      for (const target of store.current.targets) {
        if (!target.alpha) continue;
        const pointer = material.uniforms.pointer.value as Vector2;
        const near =
          pointer.x > target.left - 95 &&
          pointer.x < target.left + target.width + 95 &&
          pointer.y > target.top - 95 &&
          pointer.y < target.top + target.height + 95;
        const restingTitle = target.element.matches(
          ".ed-title > span,.ed-human-type,.ed-author-name > span,.ed-closing",
        );
        if (
          target.phase < 0.001 &&
          !restingTitle &&
          (!near || material.uniforms.pointerStrength.value < 0.01) &&
          !(
            store.current.cinematic.heroHover > 0.02 &&
            target.element.closest("#arrival")
          )
        )
          continue;
        for (
          let i = 0;
          i < target.points.length && index < limit;
          i += 2, index++
        ) {
          home.setXY(
            index,
            target.left + target.points[i],
            target.top + target.points[i + 1],
          );
          wordGroup.setX(index, target.groups[i / 2] ?? 0);
          phase.setX(index, target.phase);
          visibility.setX(index, target.alpha * target.intensity);
        }
      }
    geometry.setDrawRange(0, index);
    if (index) {
      home.needsUpdate = true;
      wordGroup.needsUpdate = true;
      phase.needsUpdate = true;
      visibility.needsUpdate = true;
    }
    material.uniforms.velocity.value = Math.min(
      Math.abs(store.current.cinematic.scrollVelocity) / 2200,
      1,
    );
    material.uniforms.direction.value = store.current.cinematic.direction;
    material.uniforms.hero.value = store.current.cinematic.heroHover;
    material.uniforms.bookBounds.value.fromArray(
      store.current.bookBounds ?? [-1, -1, -1, -1],
    );
    material.uniforms.resolution.value.set(innerWidth, innerHeight);
    const pointer = material.uniforms.pointer.value as Vector2;
    const follow = 1 - Math.exp(-12 * delta);
    pointer.x += (store.current.pointer.x - pointer.x) * follow;
    pointer.y += (store.current.pointer.y - pointer.y) * follow;
    material.uniforms.pointerStrength.value +=
      (store.current.pointer.active - material.uniforms.pointerStrength.value) *
      (1 - Math.exp(-8 * delta));
    material.uniforms.time.value = state.clock.elapsedTime;
    material.uniforms.pixelRatio.value = gl.getPixelRatio();
    if (lastCount.current !== index) {
      lastCount.current = index;
      gl.domElement.dataset.glitterPoints = String(index);
    }
    if (
      lastPointerStrength.current !== material.uniforms.pointerStrength.value
    ) {
      lastPointerStrength.current = material.uniforms.pointerStrength.value;
      gl.domElement.dataset.glitterPointer = String(
        lastPointerStrength.current,
      );
    }
  });
  return (
    <>
      <ReadingShield store={store} />
      <points
        geometry={resources.geometry}
        material={resources.material}
        frustumCulled={false}
        renderOrder={20}
      />
    </>
  );
}
