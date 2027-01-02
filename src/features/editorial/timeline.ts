export const chapterIds = [
  "arrival",
  "story",
  "human",
  "becoming",
  "preface",
  "author",
  "copy",
] as const;
export type Chapter = (typeof chapterIds)[number];
export type Pose = {
  x: number;
  y: number;
  z: number;
  scale: number;
  rx: number;
  ry: number;
  rz: number;
  open: number;
};
export type Keyframe = { at: number; pose: Pose };
const pose = (
  x: number,
  y: number,
  scale: number,
  rx: number,
  ry: number,
  rz: number,
  open = 0,
  legacyScale = 1,
  z = 0,
): Pose => {
  void legacyScale;
  return { x, y, z, scale, rx, ry, rz, open };
};
export function makeKeyframes(
  tops: Record<Chapter, number>,
  heights: Record<Chapter, number>,
  mobile: boolean,
  /** Scroll distance the Preface spends on its chapter route. */
  routeLead = 0,
): Keyframe[] {
  return [
    {
      at: 0,
      pose: pose(
        mobile ? 0.03 : 0.035,
        -0.015,
        mobile ? 0.9 : 1.16,
        0.05,
        0.38,
        -0.27,
      ),
    },
    {
      at: tops.story,
      pose: pose(
        mobile ? 0.1 : -0.255,
        mobile ? 0.26 : 0.01,
        mobile ? 0.48 : 1.04,
        0.02,
        0.17,
        -0.02,
        0,
        0.7,
      ),
    },
    {
      at: tops.story + heights.story * 0.38,
      pose: pose(
        mobile ? -0.1 : 0.255,
        mobile ? 0.26 : 0.02,
        mobile ? 0.48 : 1,
        0.03,
        Math.PI,
        0.09,
        0,
        0.4,
      ),
    },
    {
      at: tops.story + heights.story * 0.48,
      pose: pose(
        mobile ? -0.08 : 0.22,
        mobile ? 0.26 : 0.02,
        mobile ? 0.48 : 1,
        0.03,
        Math.PI,
        0.08,
      ),
    },
    {
      at: tops.story + heights.story * 0.64,
      pose: pose(
        mobile ? 0.08 : -0.22,
        mobile ? 0.26 : 0.01,
        mobile ? 0.48 : 0.98,
        0.01,
        Math.PI * 2,
        -0.03,
      ),
    },
    {
      at: tops.story + heights.story * 0.78,
      pose: pose(
        mobile ? 0.1 : -0.23,
        mobile ? 0.26 : 0.01,
        mobile ? 0.48 : 0.98,
        0.01,
        Math.PI * 2,
        -0.03,
        0,
        0.8,
      ),
    },
    {
      at: tops.human,
      pose: pose(
        mobile ? 0.05 : 0.23,
        mobile ? -0.05 : -0.02,
        mobile ? 0.8 : 1.12,
        0,
        Math.PI * 2,
        0.22,
        0,
        0.6,
      ),
    },
    {
      at: tops.human + heights.human * 0.48,
      pose: pose(
        mobile ? -0.02 : 0.2,
        mobile ? -0.04 : -0.02,
        mobile ? 0.8 : 1.12,
        Math.PI,
        Math.PI * 2 - 0.45,
        0.2,
      ),
    },
    {
      at: tops.human + heights.human * 0.82,
      pose: pose(
        mobile ? 0.04 : 0.22,
        mobile ? -0.05 : -0.02,
        mobile ? 0.8 : 1.1,
        Math.PI * 2,
        Math.PI * 2,
        0.04,
      ),
    },
    {
      at: tops.becoming,
      pose: pose(
        mobile ? 0.0 : -0.13,
        mobile ? 0 : 0.025,
        mobile ? 0.75 : 0.86,
        Math.PI * 2,
        Math.PI * 2 + 0.52,
        -0.14,
        0,
        1.4,
        -0.25,
      ),
    },
    {
      at: tops.becoming + heights.becoming * 0.1,
      pose: pose(
        mobile ? 0.0 : -0.1,
        mobile ? 0 : 0.025,
        mobile ? 0.75 : 0.86,
        Math.PI * 2,
        Math.PI * 2 + 0.52,
        -0.14,
        0.85,
        1.4,
        -0.25,
      ),
    },
    {
      at: tops.becoming + heights.becoming * 0.65,
      pose: pose(
        mobile ? 0.07 : 0.19,
        mobile ? 0.02 : -0.035,
        mobile ? 0.7 : 0.92,
        Math.PI * 2,
        Math.PI * 2 + 0.35,
        0.14,
        0.92,
        1.2,
      ),
    },
    {
      at: tops.becoming + heights.becoming * 0.9,
      pose: pose(
        mobile ? 0.07 : 0.19,
        mobile ? 0.02 : -0.035,
        mobile ? 0.7 : 0.92,
        Math.PI * 2,
        Math.PI * 2 + 0.35,
        0.14,
        0,
        1.2,
      ),
    },
    {
      at: tops.preface,
      pose: pose(
        mobile ? 0.95 : 0.21,
        mobile ? -0.03 : -0.04,
        mobile ? 0.5 : 0.9,
        Math.PI * 2,
        Math.PI * 2 + 0.05,
        -0.025,
        0,
        0.45,
      ),
    },
    {
      at: tops.preface + routeLead,
      pose: pose(
        mobile ? 0.95 : 0.21,
        mobile ? -0.03 : -0.04,
        mobile ? 0.5 : 0.9,
        Math.PI * 2,
        Math.PI * 2 + 0.05,
        -0.025,
        0,
        0.45,
      ),
    },
    {
      at: tops.preface + routeLead + (heights.preface - routeLead) * 0.26,
      pose: pose(
        mobile ? 0.19 : -0.12,
        mobile ? -0.05 : -0.04,
        mobile ? 0.56 : 0.82,
        Math.PI * 2,
        Math.PI * 2 - 0.09,
        0.035,
        1,
        0.22,
      ),
    },
    {
      at: tops.preface + routeLead + (heights.preface - routeLead) * 0.77,
      pose: pose(
        mobile ? 0.19 : 0.12,
        mobile ? -0.05 : -0.04,
        mobile ? 0.56 : 0.82,
        Math.PI * 2,
        Math.PI * 2 + 0.06,
        -0.025,
        1,
        0.12,
      ),
    },
    {
      at: tops.author,
      pose: pose(
        mobile ? -0.85 : -0.85,
        mobile ? -0.35 : -0.25,
        0.22,
        Math.PI * 2 + 0.25,
        Math.PI * 2 - 0.65,
        -0.15,
        0,
        0.6,
        -3,
      ),
    },
    {
      at: tops.author + heights.author * 0.7,
      pose: pose(
        mobile ? -0.9 : -0.9,
        -0.35,
        0.15,
        Math.PI * 2 + 0.2,
        Math.PI * 2 - 0.5,
        -0.12,
        0,
        0.3,
        -5,
      ),
    },
    {
      at: tops.copy,
      pose: pose(
        mobile ? 0.0 : -0.21,
        mobile ? 0.14 : 0,
        mobile ? 0.83 : 1.2,
        Math.PI * 2,
        Math.PI * 2 - 0.5,
        -0.04,
        0,
        0.2,
      ),
    },
    {
      at: tops.copy + heights.copy * 0.45,
      pose: pose(
        mobile ? 0.0 : -0.21,
        mobile ? 0.14 : 0,
        mobile ? 0.83 : 1.2,
        Math.PI * 2,
        Math.PI * 4 - 0.5,
        -0.04,
      ),
    },
    {
      at: tops.copy + heights.copy * 0.7,
      pose: pose(
        mobile ? 0.0 : -0.21,
        mobile ? 0.14 : 0,
        mobile ? 0.83 : 1.2,
        Math.PI * 2,
        Math.PI * 4,
        -0.04,
        0,
        0.15,
      ),
    },
  ];
}
export function samplePose(y: number, keys: Keyframe[]): Pose {
  return samplePoseInto(y, keys, { ...keys[0].pose });
}
export function samplePoseInto(
  y: number,
  keys: Keyframe[],
  target: Pose,
): Pose {
  if (!keys.length) throw Error("No editorial keyframes");
  if (y <= keys[0].at) {
    Object.assign(target, keys[0].pose);
    return target;
  }
  let next = 1;
  while (next < keys.length && keys[next].at <= y) next++;
  if (next === keys.length) {
    Object.assign(target, keys[next - 1].pose);
    return target;
  }
  const from = keys[next - 1].pose;
  const to = keys[next].pose;
  const fraction =
    (y - keys[next - 1].at) / (keys[next].at - keys[next - 1].at);
  const t = fraction * fraction * (3 - 2 * fraction);
  target.x = from.x + (to.x - from.x) * t;
  target.y = from.y + (to.y - from.y) * t;
  target.z = from.z + (to.z - from.z) * t;
  target.scale = from.scale + (to.scale - from.scale) * t;
  target.rx = from.rx + (to.rx - from.rx) * t;
  target.ry = from.ry + (to.ry - from.ry) * t;
  target.rz = from.rz + (to.rz - from.rz) * t;
  target.open = from.open + (to.open - from.open) * t;
  return target;
}
