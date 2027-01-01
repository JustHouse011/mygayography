import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { Group, MathUtils } from "three";
import {
  angles,
  type View,
  type Composition,
  type book,
} from "../../config/experience";
import {
  imageTexture,
  placeholderBackTexture,
  publishingTexture,
} from "../materials/textures";
import OpeningPages, { interiorTexture } from "./OpeningPages";
import { type ReviewMotion } from "../../features/lab/review/useReviewPlayback";
type Props = {
  opening?: { current: number };
  page?: { current: number };
  review?: ReviewMotion;
  reflection?: boolean;
  view: View;
  playing: boolean;
  reduced: boolean;
  composition: Composition;
  cover: HTMLImageElement | null;
  back: HTMLImageElement | null;
  spine: HTMLImageElement | null;
  dimensions: typeof book;
};
export default function Book(p: Props) {
  const ref = useRef<Group>(null);
  const frontHinge = useRef<Group>(null);
  const interior = useMemo(
    () => (p.opening ? interiorTexture() : null),
    [p.opening],
  );
  const insideBackCover = useMemo(
    () => (p.opening ? interiorTexture("back-cover") : null),
    [p.opening],
  );
  useEffect(
    () => () => {
      interior?.dispose();
      insideBackCover?.dispose();
    },
    [interior, insideBackCover],
  );
  const [initial] = useState(angles[p.view]);
  const { invalidate, gl } = useThree();
  const resources = useMemo(
    () => ({
      pages: publishingTexture("pages"),
      spine: publishingTexture("spine"),
      grain: publishingTexture("grain"),
    }),
    [],
  );
  const cover = useMemo(
    () => (p.cover ? imageTexture(p.cover) : null),
    [p.cover],
  );
  const back = useMemo(() => (p.back ? imageTexture(p.back) : null), [p.back]);
  const placeholderBack = useMemo(
    () => (p.back ? null : placeholderBackTexture()),
    [p.back],
  );
  const spine = useMemo(
    () => (p.spine ? imageTexture(p.spine) : null),
    [p.spine],
  );
  useEffect(
    () => () => Object.values(resources).forEach((t) => t.dispose()),
    [resources],
  );
  useEffect(() => () => cover?.dispose(), [cover]);
  useEffect(() => () => back?.dispose(), [back]);
  useEffect(() => () => placeholderBack?.dispose(), [placeholderBack]);
  useEffect(() => () => spine?.dispose(), [spine]);
  useEffect(() => {
    gl.domElement.setAttribute("data-cover", cover ? "ready" : "unavailable");
    gl.domElement.setAttribute(
      "data-cover-ratio",
      String(p.dimensions.width / p.dimensions.height),
    );
    invalidate();
  }, [cover, p.dimensions.width, p.dimensions.height, gl, invalidate]);
  useFrame((s, delta) => {
    const g = ref.current;
    if (!g) return;
    if (p.opening && frontHinge.current) {
      frontHinge.current.rotation.y = -Math.PI * 0.94 * p.opening.current;
      gl.domElement.setAttribute(
        "data-book-open",
        p.opening.current.toFixed(4),
      );
    }
    const dt = Math.min(delta, 1);
    const base = angles[p.view];
    const t = p.review?.enabled ? p.review.time.current : s.clock.elapsedTime;
    const a =
      p.review?.enabled && p.view === "three-quarter" && !p.reduced
        ? [
            base[0],
            base[1] + Math.sin(t * 0.14) * 0.1,
            base[2] + Math.sin(t * 0.12) * 0.012,
          ]
        : base;
    const scale = p.composition === "geography" ? 0.84 : 1;
    let unsettled = false;
    for (const [key, index] of [
      ["x", 0],
      ["y", 1],
      ["z", 2],
    ] as const) {
      g.rotation[key] = p.reduced
        ? a[index]
        : MathUtils.damp(g.rotation[key], a[index], 6, dt);
      if (Math.abs(g.rotation[key] - a[index]) > 0.001) unsettled = true;
    }
    g.scale.setScalar(
      p.reduced ? scale : MathUtils.damp(g.scale.x, scale, 5, dt),
    );
    const targetY =
      p.playing || p.review?.enabled ? Math.sin(t * 0.42) * 0.035 : 0;
    g.position.y = p.reduced ? 0 : MathUtils.damp(g.position.y, targetY, 5, dt);
    gl.domElement.setAttribute(
      "data-view-settled",
      unsettled ? "false" : "true",
    );
    gl.domElement.setAttribute("data-view", p.view);
    if (
      unsettled ||
      Math.abs(g.scale.x - scale) > 0.001 ||
      Math.abs(g.position.y - targetY) > 0.001
    )
      invalidate();
  });
  const { width: w, height: h, depth: d } = p.dimensions;
  return (
    <group ref={ref} rotation={initial} visible={p.composition !== "portrait"}>
      <RoundedBox
        args={[w - 0.095, h - 0.11, d - 0.06]}
        radius={0.009}
        smoothness={3}
      >
        <meshStandardMaterial
          color="#d9d5c9"
          transparent={p.reflection}
          opacity={p.reflection ? 0.08 : 1}
          depthWrite={!p.reflection}
          roughness={0.86}
        />
      </RoundedBox>
      <mesh position={[w / 2 - 0.044, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[d - 0.06, h - 0.11]} />
        <meshStandardMaterial
          transparent={p.reflection}
          opacity={p.reflection ? 0.08 : 1}
          depthWrite={!p.reflection}
          map={resources.pages}
          roughness={0.88}
        />
      </mesh>
      {[-1, 1]
        .filter((side) => !p.opening || side === -1)
        .map((side) => (
          <group key={side}>
            <RoundedBox
              position={[0, 0, (side * d) / 2]}
              args={[w, h, 0.056]}
              radius={0.022}
              smoothness={4}
            >
              <meshPhysicalMaterial
                color="#080808"
                transparent={p.reflection}
                opacity={p.reflection ? 0.12 : 1}
                depthWrite={!p.reflection}
                roughness={0.43}
                roughnessMap={resources.grain}
                bumpMap={resources.grain}
                bumpScale={0.002}
                metalness={0.08}
                clearcoat={0.22}
              />
            </RoundedBox>
            <mesh
              position={[0, side * (h / 2 - 0.052), 0]}
              rotation={[side === 1 ? -Math.PI / 2 : Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[w - 0.095, d - 0.06]} />
              <meshStandardMaterial
                transparent={p.reflection}
                opacity={p.reflection ? 0.08 : 1}
                depthWrite={!p.reflection}
                map={resources.pages}
                roughness={0.9}
              />
            </mesh>
          </group>
        ))}
      <mesh position={[-w / 2 + 0.035, 0, 0]}>
        <cylinderGeometry
          args={[
            d / 2 + 0.028,
            d / 2 + 0.028,
            h,
            24,
            1,
            true,
            Math.PI,
            Math.PI,
          ]}
        />
        <meshStandardMaterial
          transparent={p.reflection}
          opacity={p.reflection ? 0.1 : 1}
          depthWrite={!p.reflection}
          map={spine ?? resources.spine}
          roughness={0.4}
          metalness={0.22}
        />
      </mesh>
      {cover && !p.opening && (
        <mesh position={[0, 0, d / 2 + 0.029]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial
            map={cover}
            toneMapped={false}
            transparent={p.reflection}
            opacity={p.reflection ? 0.15 : 1}
            depthWrite={!p.reflection}
          />
        </mesh>
      )}
      {p.opening && (
        <>
          <group ref={frontHinge} position={[-w / 2, 0, d / 2]}>
            <RoundedBox
              position={[w / 2, 0, 0]}
              args={[w, h, 0.056]}
              radius={0.022}
              smoothness={4}
            >
              <meshPhysicalMaterial
                color="#080808"
                roughness={0.43}
                roughnessMap={resources.grain}
                bumpMap={resources.grain}
                bumpScale={0.002}
                metalness={0.08}
                clearcoat={0.22}
              />
            </RoundedBox>
            {cover && (
              <mesh position={[w / 2, 0, 0.029]}>
                <planeGeometry args={[w, h]} />
                <meshBasicMaterial map={cover} toneMapped={false} />
              </mesh>
            )}
            <mesh position={[w / 2, 0, -0.029]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[w - 0.035, h - 0.035]} />
              <meshStandardMaterial map={interior} roughness={0.9} />
            </mesh>
          </group>
          <mesh position={[0, 0, d / 2 - 0.033]}>
            <planeGeometry args={[w - 0.1, h - 0.11]} />
            <meshStandardMaterial
              map={insideBackCover ?? resources.pages}
              roughness={0.9}
            />
          </mesh>
          <mesh
            position={[0, h / 2 - 0.052, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[w - 0.095, d - 0.06]} />
            <meshStandardMaterial map={resources.pages} roughness={0.9} />
          </mesh>
          {p.page && (
            <OpeningPages
              width={w}
              height={h}
              depth={d}
              opening={p.opening}
              page={p.page}
            />
          )}
        </>
      )}
      {(back || placeholderBack) && (
        <mesh position={[0, 0, -d / 2 - 0.029]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial
            map={back ?? placeholderBack}
            toneMapped={false}
            transparent={p.reflection}
            opacity={p.reflection ? 0.15 : 1}
            depthWrite={!p.reflection}
          />
        </mesh>
      )}
    </group>
  );
}
