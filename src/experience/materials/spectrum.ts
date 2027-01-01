export const PRIDE_COLORS = [
  "#FF3B3B",
  "#FF9A1F",
  "#FFE53B",
  "#2FD36B",
  "#3D8BFF",
  "#B45CFF",
] as const;

export const PRIDE_PARTICLE_SHARE = 0.4;
export const PRIDE_PARTICLE_THRESHOLD = 1 - PRIDE_PARTICLE_SHARE;
export const PRIDE_PARTICLE_SIZE_MULTIPLIER = 1.25;

const prideStops = PRIDE_COLORS.map((hex) => {
  const channels = [1, 3, 5].map(
    (start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255,
  );
  return `vec3(${channels.map((channel) => channel.toFixed(6)).join(",")})`;
});
const prideSegments = prideStops
  .slice(0, -1)
  .map((color, index) => `if(i<${index + 1}.)return ${color};`)
  .join("\n");

export const spectrumGLSL = `vec3 pride(float h){float i=floor(fract(h)*${prideStops.length}.);
${prideSegments}
return ${prideStops[prideStops.length - 1]};}`;
