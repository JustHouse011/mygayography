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

/** A tumbling hexagonal flake: tilts, shades across its face and flashes when it catches the light. */
export const flakeGLSL = `vec4 flake(vec2 pc,float s,float spin,vec3 base){
vec2 c=pc-.5;float a=s*6.2831+spin;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*c;
float tilt=.35+.65*abs(cos(spin*1.7+s*40.));q.y/=tilt;
float d=max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y));float body=1.-smoothstep(.25,.33,d);
float glint=pow(max(0.,cos(spin*2.3+s*91.)),16.);
vec2 r=abs(c);float star=glint*max(exp(-r.x*38.-r.y*7.),exp(-r.y*38.-r.x*7.));
float shade=.62+.55*tilt+q.x*.7;
vec3 color=mix(base*shade,vec3(1.),clamp(glint*.75*body+star,0.,1.));
return vec4(color,max(body,star));}`;
