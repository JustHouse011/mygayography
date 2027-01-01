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
const pageWidth = 1024;
const pageHeight = 1536;
const pageMargin = 104;
const sheetCount = Math.ceil((placeholders.insidePages.length - 1) / 2);

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  let line = "";
  for (const word of text.split(/\s+/u)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = candidate;
    }
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineHeight;
}

export function interiorTexture(pageIndex: number | "back-cover" = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f5f2ed";
  ctx.fillRect(0, 0, pageWidth, pageHeight);
  ctx.fillStyle = "#181818";
  const page =
    pageIndex === "back-cover"
      ? placeholders.insideBackCover
      : placeholders.insidePages[pageIndex];
  if (!page) throw new RangeError(`Book page ${pageIndex} is unavailable.`);
  const heading =
    "number" in page &&
    typeof page.number === "number" &&
    "title" in page &&
    typeof page.title === "string"
      ? `${page.number}. ${page.title}`
      : "heading" in page && typeof page.heading === "string"
        ? page.heading
        : "";
  let y = 180;
  ctx.font = "58px Georgia";
  y = drawWrapped(
    ctx,
    heading,
    pageMargin,
    y,
    pageWidth - pageMargin * 2,
    70,
  );
  y += 48;

  if ("entries" in page && Array.isArray(page.entries)) {
    ctx.font = "25px Georgia";
    for (const entry of page.entries) {
      const numberWidth = entry.page ? ctx.measureText(entry.page).width : 0;
      const titleWidth =
        pageWidth - pageMargin * 2 - numberWidth - 32;
      const previousY = y;
      y = drawWrapped(
        ctx,
        entry.title,
        pageMargin,
        y,
        titleWidth,
        34,
      );
      if (entry.page) {
        ctx.textAlign = "right";
        ctx.fillText(entry.page, pageWidth - pageMargin, previousY);
        ctx.textAlign = "left";
      }
      y = Math.max(y, previousY + 48) + 10;
    }
  } else if ("paragraphs" in page && Array.isArray(page.paragraphs)) {
    ctx.font = "30px Georgia";
    for (const paragraph of page.paragraphs) {
      y = drawWrapped(
        ctx,
        paragraph,
        pageMargin,
        y,
        pageWidth - pageMargin * 2,
        46,
      );
      y += 42;
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createBackPageGeometry(front: PlaneGeometry) {
  const back = front.clone();
  back.setAttribute("position", front.attributes.position);
  back.setAttribute("normal", front.attributes.normal);
  const uv = back.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    // A turned sheet flips left to right only, so mirror U and leave V alone.
    uv.setXY(i, 1 - uv.getX(i), uv.getY(i));
  }
  return back;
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
        { length: sheetCount },
        () => new PlaneGeometry(width - 0.11, height - 0.12, 32, 8),
      ),
    [width, height],
  );
  const backs = useMemo(() => geometry.map(createBackPageGeometry), [geometry]);
  const printed = useMemo(
    () =>
      Array.from({ length: sheetCount * 2 }, (_, index) =>
        interiorTexture(index + 1),
      ),
    [],
  );
  const endpaper = useMemo(() => interiorTexture("back-cover"), []);
  const endpaperMesh = useRef<Mesh>(null);
  useEffect(() => () => endpaper.dispose(), [endpaper]);
  useEffect(() => () => backs.forEach((g) => g.dispose()), [backs]);
  useEffect(
    () => () => {
      geometry.forEach((g) => g.dispose());
      printed.forEach((texture) => texture.dispose());
    },
    [geometry, printed],
  );
  useFrame(() => {
    if (endpaperMesh.current)
      endpaperMesh.current.visible = opening.current > 0.01;
    geometry.forEach((g, index) => {
      const progress = Math.min(1, Math.max(0, page.current - index));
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
          // Row 0 is the top, matching PlaneGeometry's UVs and front face.
          (0.5 - v) * (height - 0.12) +
            Math.sin(u * Math.PI) *
              Math.sin(angle) *
              0.014 *
              Math.cos(v * Math.PI),
        );
        pos.setZ(
          i,
          // Stay above the page block; the last page turned ends up on top.
          depth / 2 -
            0.028 +
            ((geometry.length - index - 1) * (1 - progress) +
              index * progress) *
              0.0015 +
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
      {/* The last right-hand page, revealed once every sheet has turned. */}
      <mesh ref={endpaperMesh} position={[0, 0, depth / 2 - 0.029]}>
        <planeGeometry args={[width - 0.11, height - 0.12]} />
        <meshStandardMaterial map={endpaper} roughness={0.9} />
      </mesh>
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
            map={printed[i * 2]}
            side={FrontSide}
            roughness={0.9}
          />
        </mesh>
      ))}
      {backs.map((g, i) => (
        <mesh frustumCulled={false} key={`back-${i}`} geometry={g}>
          <meshStandardMaterial
            map={printed[i * 2 + 1]}
            side={BackSide}
            roughness={0.9}
          />
        </mesh>
      ))}
    </>
  );
}
