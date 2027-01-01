export type CinematicState = {
  arrival: number;
  preparedFrames: number;
  sceneProgress: number;
  heroTarget: number;
  heroHover: number;
  heroPinned: boolean;
  heroFocus: boolean;
  heroRegion?: [number, number, number, number];
  scrollVelocity: number;
  direction: number;
  linearVelocity: number;
  angularVelocity: number;
  quality: "rich" | "standard" | "mobile" | "adaptive";
  echoes: number;
};
export const createCinematicState = (): CinematicState => ({
  arrival: 0,
  preparedFrames: 0,
  sceneProgress: 0,
  heroTarget: 0,
  heroHover: 0,
  heroPinned: false,
  heroFocus: false,
  scrollVelocity: 0,
  direction: 0,
  linearVelocity: 0,
  angularVelocity: 0,
  quality: "standard",
  echoes: 0,
});
export function motionEnergy(linear: number, angular: number, scroll: number) {
  return Math.min(
    1,
    Math.max(
      0,
      (linear - 0.035) * 0.5,
      (angular - 0.035) * 0.7,
      Math.min(Math.abs(scroll) / 2200, 0.8),
    ),
  );
}
export function echoOpacity(age: number, strength: number, lifetime = 0.85) {
  return (
    Math.max(0, 1 - age / lifetime) ** 1.25 *
    Math.min(1, Math.max(0, strength)) *
    0.82
  );
}
export type Echo = {
  time: number;
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: number;
  opening: number;
  strength: number;
  vertices: Float32Array;
  count: number;
};
/** Fixed storage: recording never allocates another transform or vertex array. */
export class TransformHistory {
  readonly slots: Echo[];
  cursor = 0;
  size = 0;
  constructor(
    readonly capacity: number,
    readonly vertexCapacity: number,
  ) {
    this.slots = Array.from({ length: capacity }, () => ({
      time: -Infinity,
      position: [0, 0, 0],
      quaternion: [0, 0, 0, 1],
      scale: 1,
      opening: 0,
      strength: 0,
      vertices: new Float32Array(vertexCapacity * 3),
      count: 0,
    }));
  }
  push(
    time: number,
    position: readonly number[],
    quaternion: readonly number[],
    scale: number,
    opening: number,
    strength: number,
    vertices: Float32Array,
    count: number,
  ) {
    const slot = this.slots[this.cursor];
    slot.time = time;
    slot.scale = scale;
    slot.opening = opening;
    slot.strength = strength;
    slot.count = Math.min(count, this.vertexCapacity);
    for (let i = 0; i < 3; i++) slot.position[i] = position[i];
    for (let i = 0; i < 4; i++) slot.quaternion[i] = quaternion[i];
    for (let i = 0; i < slot.count * 3; i++) slot.vertices[i] = vertices[i];
    this.cursor = (this.cursor + 1) % this.capacity;
    this.size = Math.min(this.size + 1, this.capacity);
  }
  recent(now: number, lifetime = 0.85) {
    return this.recentInto(now, lifetime, []);
  }
  recentInto(now: number, lifetime: number, result: Echo[]) {
    result.length = 0;
    for (const slot of this.slots)
      if (slot.count && now - slot.time > 0.035 && now - slot.time < lifetime)
        result.push(slot);
    result.sort((a, b) => b.time - a.time);
    return result;
  }
  clear() {
    this.size = 0;
    this.cursor = 0;
    for (const slot of this.slots) {
      slot.time = -Infinity;
      slot.count = 0;
    }
  }
}
