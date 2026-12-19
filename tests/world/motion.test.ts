import { describe, expect, it } from "vitest";
import { STEP_MS, canStep, createMotion, currentDir, pressKey, releaseKey, renderPos, startSlide, walkFrame } from "../../src/lib/world/motion";

describe("motion: smooth tile movement", () => {
  it("mashing keys never moves more than one tile per step", () => {
    let m = createMotion({ x: 5, y: 5 });
    m = { ...m, lastStepAt: 1000 };
    expect(canStep(m, 1000 + 20)).toBe(false);
    expect(canStep(m, 1000 + STEP_MS)).toBe(true);
  });
  it("releasing one key falls back to another key still held", () => {
    let m = createMotion({ x: 0, y: 0 });
    m = pressKey(m, "up");
    m = pressKey(m, "left");
    expect(currentDir(m)).toBe("left");
    m = releaseKey(m, "left");
    expect(currentDir(m)).toBe("up");
    m = releaseKey(m, "up");
    expect(currentDir(m)).toBeNull();
  });
  it("a new slide starts where the hero is drawn, not where it was logically (no teleport)", () => {
    let m = createMotion({ x: 5, y: 5 });
    m = startSlide(m, { x: 6, y: 5 }, 0);
    const mid = renderPos(m, STEP_MS / 2);
    expect(mid.x).toBeCloseTo(5.5, 5);
    m = startSlide(m, { x: 6, y: 6 }, STEP_MS / 2); // interrupted by a knockback
    expect(renderPos(m, STEP_MS / 2)).toEqual(mid);
  });
  it("slide lasts exactly one step, so continuous walking never pauses", () => {
    let m = startSlide(createMotion({ x: 0, y: 0 }), { x: 1, y: 0 }, 0);
    expect(renderPos(m, STEP_MS).x).toBe(1);
    expect(renderPos(m, STEP_MS - 1).x).toBeLessThan(1);
  });
  it("walk frames alternate by time while moving and rest at 0", () => {
    expect(walkFrame(false, 999)).toBe(0);
    expect(walkFrame(true, 0)).not.toBe(walkFrame(true, STEP_MS));
  });
});
