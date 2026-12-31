export type RendererInfo = {
  vendor: string;
  renderer: string;
  unmaskedVendor: string | null;
  unmaskedRenderer: string | null;
  version: string;
  classification: "software" | "hardware-reported" | "unknown";
  note: string;
};
export type FrameSample = {
  ms: number;
  calls: number;
  triangles: number;
  textures: number;
  dpr: number;
};
export type ProfileRequest = {
  id: string;
  composition: string;
  seconds: number;
  warmupSeconds: number;
  quality: string;
  motion: string;
};
export function classifyRenderer(
  renderer: string,
): RendererInfo["classification"] {
  if (
    /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render/i.test(
      renderer,
    )
  )
    return "software";
  if (
    /nvidia|geforce|radeon|\bamd\b|intel|apple|adreno|mali|powervr|qualcomm/i.test(
      renderer,
    )
  )
    return "hardware-reported";
  return "unknown";
}
export function quantile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
}
function range(values: number[]) {
  return {
    mean: values.reduce((a, b) => a + b, 0) / values.length,
    min: values.reduce((a, b) => Math.min(a, b), Infinity),
    max: values.reduce((a, b) => Math.max(a, b), -Infinity),
  };
}
export function summarize(samples: FrameSample[]) {
  if (
    !samples.length ||
    samples.some((s) => !Number.isFinite(s.ms) || s.ms <= 0)
  )
    throw Error("No valid rendered-frame sample");
  const times = samples.map((s) => s.ms);
  const elapsedMs = times.reduce((a, b) => a + b, 0);
  const thresholds = [8.333, 16.667, 33.333, 50, 100, Infinity];
  let low = 0;
  const histogram = thresholds.map((high) => {
    const bin = {
      fromMs: low,
      toMs: Number.isFinite(high) ? high : null,
      frames: times.filter((t) => t >= low && t < high).length,
    };
    low = high;
    return bin;
  });
  return {
    frames: times.length,
    elapsedMs,
    averageFPS: (times.length * 1000) / elapsedMs,
    medianFPS: quantile(
      times.map((ms) => 1000 / ms),
      0.5,
    ),
    frameTimeMs: {
      p50: quantile(times, 0.5),
      p95: quantile(times, 0.95),
      p99: quantile(times, 0.99),
      min: times.reduce((a, b) => Math.min(a, b), Infinity),
      max: times.reduce((a, b) => Math.max(a, b), -Infinity),
    },
    histogram,
    drawCalls: range(samples.map((s) => s.calls)),
    triangles: range(samples.map((s) => s.triangles)),
    textureCount: range(samples.map((s) => s.textures)),
    dpr: range(samples.map((s) => s.dpr)),
  };
}
export type ProfileResult = ReturnType<typeof summarize> & {
  request: ProfileRequest;
  renderer: RendererInfo;
  startedAt: string;
  viewport: { width: number; height: number };
  frameTimesMs: number[];
  limitations: string[];
};
export type ProfileEvent = {
  status: "warming" | "measuring" | "complete" | "interrupted";
  progress: number;
  result?: ProfileResult;
  message?: string;
};
export function readRenderer(
  context: WebGLRenderingContext | WebGL2RenderingContext,
): RendererInfo {
  const ext = context.getExtension("WEBGL_debug_renderer_info");
  const unmaskedRenderer = ext
    ? String(context.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    : null;
  const unmaskedVendor = ext
    ? String(context.getParameter(ext.UNMASKED_VENDOR_WEBGL))
    : null;
  const renderer = String(context.getParameter(context.RENDERER));
  return {
    vendor: String(context.getParameter(context.VENDOR)),
    renderer,
    unmaskedVendor,
    unmaskedRenderer,
    version: String(context.getParameter(context.VERSION)),
    classification: classifyRenderer(unmaskedRenderer ?? renderer),
    note: "Classification uses browser-reported renderer strings. Hardware-reported is not independent proof of GPU acceleration; privacy restrictions may hide the device.",
  };
}
