import { CanvasTexture, SRGBColorSpace, Texture } from "three";
import placeholders from "../../content/book-placeholders.json";
export function imageTexture(image: HTMLImageElement) {
  const t = new Texture(image);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export function publishingTexture(kind: "spine" | "pages" | "grain") {
  const c = document.createElement("canvas");
  c.width = kind === "spine" ? 256 : 512;
  c.height = 1024;
  const x = c.getContext("2d")!;
  x.fillStyle =
    kind === "pages" ? "#ddd9cf" : kind === "grain" ? "#888888" : "#080808";
  x.fillRect(0, 0, c.width, c.height);
  if (kind === "pages") {
    for (let y = 0; y < c.height; y += 3) {
      x.fillStyle = y % 9 === 0 ? "#aaa69d" : "#c6c2b8";
      x.fillRect(0, y, c.width, 1);
    }
  } else if (kind === "grain") {
    let seed = 32;
    for (let i = 0; i < 25000; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const a = seed % 512;
      const b = (seed >>> 10) % 1024;
      x.fillStyle = i % 2 ? "#8c8c8c" : "#848484";
      x.fillRect(a, b, 1, 1);
    }
  } else {
    x.save();
    x.translate(128, 512);
    x.rotate(-Math.PI / 2);
    x.textAlign = "center";
    x.fillStyle = "#d6d3cc";
    x.font = "36px Georgia";
    x.fillText("MY GAYOGRAPHY", 30, 10);
    x.font = "21px sans-serif";
    x.fillText("THAMI DISH", -330, 10);
    x.strokeStyle = "#d6d3cc";
    x.lineWidth = 3;
    for (const a of [325, 349]) {
      x.beginPath();
      x.ellipse(a, -2, 17, 25, 0, 0, Math.PI * 2);
      x.stroke();
    }
    x.restore();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
export function placeholderBackTexture() {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 1152;
  const x = c.getContext("2d")!;
  x.fillStyle = "#080808";
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#b8b8b8";
  x.lineWidth = 2;
  x.strokeRect(48, 48, c.width - 96, c.height - 96);
  x.fillStyle = "#e5e4e2";
  x.textAlign = "center";
  x.font = "30px Georgia";
  x.fillText("MY GAYOGRAPHY", c.width / 2, 150);
  x.fillStyle = "#d5d2cd";
  x.font = "25px Georgia";
  const words = placeholders.backCover.split(/\s+/);
  let line = "";
  let y = 270;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (x.measureText(candidate).width > 570) {
      x.fillText(line, c.width / 2, y);
      line = word;
      y += 42;
    } else line = candidate;
  }
  if (line) x.fillText(line, c.width / 2, y);
  x.fillStyle = "#b9b6b2";
  x.font = "21px Georgia";
  x.fillText("THAMI DISH", c.width / 2, 1000);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
