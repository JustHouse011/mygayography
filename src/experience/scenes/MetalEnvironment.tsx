import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState, memo } from "react";
import { Group } from "three";
import {
  PRIDE_PARTICLE_SIZE_MULTIPLIER,
  PRIDE_PARTICLE_THRESHOLD,
  flakeGLSL, spectrumGLSL,
} from "../materials/spectrum";
const prideThreshold = PRIDE_PARTICLE_THRESHOLD.toFixed(2);
const prideSizeMultiplier = PRIDE_PARTICLE_SIZE_MULTIPLIER.toFixed(2);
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
          fog={false}
          toneMapped={false}
          vertexShader={`varying float a;varying float h;varying float spin;void main(){h=fract(position.x*7.31+position.y*3.17);float pick=step(${prideThreshold},fract(h*11.3));vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(8./-mv.z,.7,1.8)*mix(1.,${prideSizeMultiplier},pick);a=.4;spin=(mv.x+mv.y)*3.;gl_PointSize*=(1.4+2.2*pow(fract(h*5.3),4.));}`}
          fragmentShader={`${spectrumGLSL}${flakeGLSL}varying float a;varying float h;varying float spin;void main(){bool c=fract(h*11.3)>=${prideThreshold};vec4 f=flake(gl_PointCoord,h,spin,c?pride(h):vec3(.9,.91,1.));if(f.a<.01)discard;gl_FragColor=vec4(f.rgb,f.a*(c?.75:a));}`}
        />
      </points>
    </group>
  );
}
