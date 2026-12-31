export type Assets = {
  frontCover: string | null;
  backCover: string | null;
  spine: string | null;
  portrait: string | null;
  transparentPortrait?: string | null;
  model: string | null;
  canonicalUrl: string | null;
  book: { height: number; depth: number };
};
export const book = { width: (2.95 * 2) / 3, height: 2.95, depth: 0.32 };
export function bookDimensions(width: number, height: number, physical = book) {
  if (width <= 0 || height <= 0) throw Error("Invalid cover dimensions");
  return {
    width: (physical.height * width) / height,
    height: physical.height,
    depth: physical.depth,
  };
}
export function parseAssets(value: unknown): Assets {
  if (!value || typeof value !== "object")
    throw Error("Invalid asset configuration");
  const v = value as Record<string, unknown>;
  for (const key of [
    "frontCover",
    "portrait",
    "backCover",
    "spine",
    "model",
    "canonicalUrl",
  ]) {
    if (v[key] !== null && typeof v[key] !== "string")
      throw Error("Invalid " + key);
  }
  if (
    v.transparentPortrait !== undefined &&
    v.transparentPortrait !== null &&
    typeof v.transparentPortrait !== "string"
  )
    throw Error("Invalid transparentPortrait");
  const physical = v.book as Assets["book"];
  if (
    !physical ||
    !Number.isFinite(physical.height) ||
    !Number.isFinite(physical.depth) ||
    physical.height < 1 ||
    physical.height > 5 ||
    physical.depth < 0.15 ||
    physical.depth > 0.7
  )
    throw Error("Invalid book dimensions");
  return v as Assets;
}
export type View = "three-quarter" | "front" | "spine" | "pages" | "back";
export const views: View[] = [
  "three-quarter",
  "front",
  "spine",
  "pages",
  "back",
];
export const viewLabels: Record<View, string> = {
  "three-quarter": "Perspective",
  front: "Front",
  spine: "Spine",
  pages: "Page edges",
  back: "Back",
};
export const angles: Record<View, [number, number, number]> = {
  "three-quarter": [0.06, 0.42, -0.06],
  front: [0, 0, 0],
  spine: [0, Math.PI / 2, 0],
  pages: [0, -Math.PI / 2, 0],
  back: [0, Math.PI, 0],
};
export const compositions = [
  {
    id: "hero",
    letter: "A",
    name: "The Hero",
    description: "A floating object. A world of possibility.",
  },
  {
    id: "exhibition",
    letter: "B",
    name: "Luxury Product Exhibition",
    description: "Black lacquer. Silver light. The book, considered.",
  },
  {
    id: "geography",
    letter: "C",
    name: "The Geography of Becoming",
    description: "Separate territories. An interconnected self.",
  },
  {
    id: "portrait",
    letter: "D",
    name: "Behind the Words",
    description: "Thami Dish. Love Letters to My Queers.",
  },
  {
    id: "inspection",
    letter: "E",
    name: "Book Inspection",
    description: "The complete artwork, in neutral light.",
  },
] as const;
export type Composition = (typeof compositions)[number]["id"];
export const chrome = {
  color: "#e0dedb",
  metalness: 1,
  roughness: 0.19,
  clearcoat: 0.35,
};
