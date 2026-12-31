import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  FrontSide,
  BackSide,
  PlaneGeometry,
  SRGBColorSpace,
  Mesh,
} from "three";
import placeholders from "../../content/book-placeholders.json";
export function interiorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1152;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f5f2ed";
  ctx.fillRect(0, 0, 768, 1152);
  ctx.fillStyle = "#181818";
  ctx.font = "42px Georgia";
  ctx.fillText("Preface", 80, 130);
  ctx.font = "21px Georgia";
  let y = 215;
  for (const paragraph of placeholders.insidePages) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const test = line + word + " ";
      if (ctx.measureText(test).width > 600) {
        ctx.fillText(line, 80, y);
        line = word + " ";
        y += 32;
      } else line = test;
    }
    ctx.fillText(line, 80, y);
    y += 58;
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
export default function OpeningPages({
  width,
  height,
  depth,
  opening,
  page,
}: {
  width: number;
  height: number;
  depth: number;
  opening: { current: number };
  page: { current: number };
}) {
  const meshes = useRef<(Mesh | null)[]>([]);
  const geometry = useMemo(
    () =>
      Array.from(
        { length: 4 },
        () => new PlaneGeometry(width - 0.11, height - 0.12, 32, 8),
      ),
    [width, height],
  );
  const backs = useMemo(
    () =>
      geometry.map((g) => {
        const b = g.clone();
        b.setAttribute("position", g.attributes.position);
        b.setAttribute("normal", g.attributes.normal);
        const uv = b.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
        return b;
      }),
    [geometry],
  );
  useEffect(() => () => backs.forEach((g) => g.dispose()), [backs]);
  const printed = useMemo(() => interiorTexture(), []);
  useEffect(
    () => () => {
      geometry.forEach((g) => g.dispose());
      printed.dispose();
    },
    [geometry, printed],
  );
  useFrame(() => {
    geometry.forEach((g, index) => {
      const progress = Math.min(
        1,
        Math.max(0, (page.current - 0.12 - index * 0.19) / 0.24),
      );
      const angle = progress * Math.PI * 0.985 * opening.current;
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const column = i % 33;
        const row = Math.floor(i / 33);
        const u = column / 32;
        const v = row / 8;
        const theta = angle * (0.88 + 0.12 * u);
        pos.setX(i, -width / 2 + 0.055 + u * (width - 0.11) * Math.cos(theta));
        pos.setY(
          i,
          (v - 0.5) * (height - 0.12) +
            Math.sin(u * Math.PI) *
              Math.sin(angle) *
              0.014 *
              Math.cos(v * Math.PI),
        );
        pos.setZ(
          i,
          depth / 2 -
            0.035 +
            index * 0.003 +
            u * (width - 0.11) * Math.sin(theta) +
            Math.sin(u * Math.PI) *
              0.15 *
              Math.sin(angle) *
              (0.75 + 0.25 * Math.cos(v * Math.PI)),
        );
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
      const mesh = meshes.current[index];
      if (mesh) mesh.visible = opening.current > 0.01;
    });
  });
  return (
    <>
      {geometry.map((g, i) => (
        <mesh
          frustumCulled={false}
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={g}
        >
          <meshStandardMaterial
            map={printed}
            side={FrontSide}
            roughness={0.9}
          />
        </mesh>
      ))}
      {backs.map((g, i) => (
        <mesh frustumCulled={false} key={`back-${i}`} geometry={g}>
          <meshStandardMaterial map={printed} side={BackSide} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
}
