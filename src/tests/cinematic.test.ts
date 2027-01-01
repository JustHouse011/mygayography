import { describe, it, expect } from "vitest";
import { BoxGeometry, CylinderGeometry } from "three";
import {
  createCinematicState,
  TransformHistory,
  echoOpacity,
  motionEnergy,
  type Echo,
} from "../features/editorial/cinematic";
import { structuralEdges } from "../features/editorial/BookMotionTrails";
describe("bounded cinematic book echoes", () => {
  it("retains a bounded transform history without reallocating slots", () => {
    const h = new TransformHistory(3, 4),
      slot = h.slots[0],
      vertices = new Float32Array([1, 2, 3, 4, 5, 6]);
    for (let i = 0; i < 20; i++)
      h.push(i, [i, 0, 0], [0, 0, 0, 1], 1, 0, 0.8, vertices, 2);
    expect(h.size).toBe(3);
    expect(h.slots[0]).toBe(slot);
    expect(h.slots).toHaveLength(3);
    expect(h.slots.some((s) => s.position[0] === 19)).toBe(true);
  });
  it("retains angular orientation, scale and opening at capture time", () => {
    const h = new TransformHistory(2, 2);
    h.push(
      1,
      [0, 1, 2],
      [0, 0.7, 0, 0.7],
      1.2,
      0.8,
      0.7,
      new Float32Array(6),
      2,
    );
    expect(h.slots[0].quaternion).toEqual([0, 0.7, 0, 0.7]);
    expect(h.slots[0].opening).toBe(0.8);
    expect(h.slots[0].scale).toBe(1.2);
  });
  it("responds to angular motion without requiring translation", () => {
    expect(motionEnergy(0, 1, 0)).toBeGreaterThan(0.5);
    expect(motionEnergy(0, 0, 0)).toBe(0);
    expect(motionEnergy(100, 100, 90000)).toBe(1);
  });
  it("decays completely at rest and does not retain stale reverse history", () => {
    expect(echoOpacity(0.2, 1)).toBeGreaterThan(echoOpacity(0.6, 1));
    expect(echoOpacity(1, 1)).toBe(0);
    const h = new TransformHistory(3, 2);
    h.push(0, [1, 0, 0], [0, 0, 0, 1], 1, 0, 1, new Float32Array(6), 2);
    h.push(
      0.1,
      [-1, 0, 0],
      [0, -0.5, 0, 0.85],
      1,
      0,
      1,
      new Float32Array(6),
      2,
    );
    const recent: Echo[] = [];
    expect(h.recentInto(0.3, 0.85, recent)).toBe(recent);
    expect(recent[0].position[0]).toBe(-1);
    expect(h.recentInto(2, 0.85, recent)).toHaveLength(0);
    h.clear();
    expect(h.size).toBe(0);
  });
  it("extracts structural edges using the supplied mesh dimensions", () => {
    const geometry = new BoxGeometry(2, 3, 0.32);
    const edges = structuralEdges(geometry);
    expect(Math.max(...edges.filter((_, i) => i % 3 === 0))).toBeCloseTo(1);
    expect(Math.max(...edges.filter((_, i) => i % 3 === 1))).toBeCloseTo(1.5);
    expect(Math.max(...edges.filter((_, i) => i % 3 === 2))).toBeCloseTo(0.16);
    geometry.dispose();
  });
  it("does not trail the curved spine as floating chrome rings", () => {
    const g = new CylinderGeometry(0.2, 0.2, 3, 24, 1, true, Math.PI, Math.PI);
    const edges = structuralEdges(g);
    expect(edges).toHaveLength(0);
    g.dispose();
  });
  it("begins with a stable original book and no active hover or trails", () => {
    const state = createCinematicState();
    expect(state.heroHover).toBe(0);
    expect(state.echoes).toBe(0);
    expect(state.heroPinned).toBe(false);
  });
});
