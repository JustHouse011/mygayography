import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState, memo } from "react";
import { Group, MathUtils } from "three";
import { chrome, type Composition } from "../../config/experience";
import { spectrumGLSL } from "../materials/spectrum";
function StudioContent(props: { light: number; inspection: boolean }) {
  void props;
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 6]} intensity={2} />
      <Environment resolution={128}>
        <Lightformer
          intensity={4}
          position={[-4, 2, 3]}
          scale={[1.3, 7, 1]}
          rotation={[0, Math.PI / 3, 0]}
        />
        <Lightformer
          intensity={5}
          position={[4, 1, 3]}
          scale={[0.7, 6, 1]}
          rotation={[0, -Math.PI / 3, 0]}
        />
        <Lightformer
          intensity={3}
          position={[0, 5, 1]}
          scale={[5, 2, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer intensity={0.6} position={[0, 0, 6]} scale={[4, 3, 1]} />
      </Environment>
    </>
  );
}
export const Studio = memo(StudioContent);
import { type ReviewMotion } from "../../features/lab/review/useReviewPlayback";
export function Rings({
  composition,
  playing,
  reduced,
  review,
}: {
  review?: ReviewMotion;
  composition: Composition;
  playing: boolean;
  reduced: boolean;
}) {
  const ref = useRef<Group>(null);
  const targetScale =
    composition === "geography" ? 1.22 : composition === "portrait" ? 1 : 1;
  useFrame((s, delta) => {
    if (!ref.current) return;
    const dt = Math.min(delta, 1);
    ref.current.scale.setScalar(
      reduced
        ? targetScale
        : MathUtils.damp(ref.current.scale.x, targetScale, 5, dt),
    );
    if (playing) {
      const time = review?.enabled ? review.time.current : s.clock.elapsedTime;
      ref.current.rotation.y = Math.sin(time * 0.11) * 0.12;
      ref.current.rotation.z = Math.sin(time * 0.09) * 0.045;
    }
  });
  return (
    <group
      ref={ref}
      position={[0, 0, -1.7]}
      visible={composition !== "inspection" && composition !== "exhibition"}
    >
      {(composition === "portrait"
        ? [[-3.7, -1.35, -0.8, 0.38, 0.5, 0.3]]
        : [
            [0, 0, -1.75, 2.1, 0.45, 0.75],
            [-0.12, 0.15, -1.9, 2.75, 1.02, -0.52],
            [0.3, 0.1, -2.2, 3.2, 0.7, 0.22],
          ]
      ).map((a, i) => (
        <mesh
          key={i}
          position={[a[0], a[1], a[2]]}
          rotation={[a[4], a[5], i * 0.55]}
        >
          <torusGeometry args={[a[3], 0.047 + i * 0.008, 20, 144]} />
          <meshPhysicalMaterial {...chrome} />
        </mesh>
      ))}
    </group>
  );
}
export function Glitter({
  playing,
  visible = true,
}: {
  playing: boolean;
  visible?: boolean;
}) {
  const ref = useRef<Group>(null);
  const [positions] = useState(() => {
    let seed = 42;
    return Float32Array.from(
      { length: (window.innerWidth < 768 ? 100 : 260) * 3 },
      () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed / 4294967296 - 0.5) * 15;
      },
    );
  });
  useFrame((_, dt) => {
    if (ref.current && playing)
      ref.current.rotation.y += Math.min(dt, 0.05) * 0.009;
  });
  return (
    <group ref={ref} visible={visible}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader="varying float a;varying float h;void main(){h=fract(position.x*7.31+position.y*3.17);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(8./-mv.z,.7,1.8);a=.26;}"
          fragmentShader={`${spectrumGLSL}varying float a;varying float h;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;bool c=fract(h*11.3)>.75;gl_FragColor=vec4(c?pride(h):vec3(.9,.91,1.),(c?.6:a)*(1.-d*2.));}`}
        />
      </points>
    </group>
  );
}
