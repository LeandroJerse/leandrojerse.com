import { beforeEach, describe, expect, it } from "vitest";
import {
  MAP_H, MAP_W, OPPOSITE, ROOMS, ROOM_IDS, entryPoint, exitThrough, isBlocked, lockedSides, openings, reachable,
  roomOf, setActiveRoom, setOpenGates, tileAt, type Side,
} from "../../src/lib/world/map";

const SIDES: Side[] = ["north", "south", "east", "west"];
const allOpen = () => setOpenGates(ROOM_IDS);

describe("rooms", () => {
  beforeEach(() => { setOpenGates([]); setActiveRoom(1); });

  it("has five rooms of 20 x 12", () => {
    expect(ROOM_IDS).toEqual([1, 2, 3, 4, 5]);
    for (const r of ROOM_IDS) {
      expect(ROOMS[r].rows, `room ${r}`).toHaveLength(MAP_H);
      for (const row of ROOMS[r].rows) expect(row, `room ${r}`).toHaveLength(MAP_W);
    }
  });

  it("every room spawns the hero on walkable ground", () => {
    for (const r of ROOM_IDS) { setActiveRoom(r); expect(isBlocked(ROOMS[r].spawn.x, ROOMS[r].spawn.y), `room ${r}`).toBe(false); }
  });

  it("exits are linked both ways and land on walkable ground", () => {
    allOpen();
    for (const r of ROOM_IDS) {
      for (const side of Object.keys(ROOMS[r].exits) as Side[]) {
        const to = ROOMS[r].exits[side]!;
        expect(ROOMS[to].exits[OPPOSITE[side]], `${r} ${side} -> ${to}`).toBe(r);
        setActiveRoom(r);
        const doors = openings(side);
        expect(doors.length, `room ${r} has an opening to the ${side}`).toBeGreaterThan(0);
        for (const d of doors) {
          const at = entryPoint(side, d);
          setActiveRoom(to);
          expect(isBlocked(at.x, at.y), `${r}->${to} lands on ${at.x},${at.y}`).toBe(false);
          setActiveRoom(r);
        }
      }
    }
  });

  it("borders without an exit are closed", () => {
    for (const r of ROOM_IDS) {
      setActiveRoom(r);
      for (const side of SIDES) if (!ROOMS[r].exits[side]) expect(openings(side), `room ${r} ${side}`).toEqual([]);
    }
  });

  it("walking off an opening leaves through that side; off a wall it does not", () => {
    setActiveRoom(1);
    expect(exitThrough({ x: MAP_W, y: 6 })).toBe("east");
    expect(exitThrough({ x: -1, y: 6 })).toBeNull();
    expect(exitThrough({ x: 5, y: 5 })).toBeNull();
  });

  it("with gates open and the sword, every place and every exit is reachable from the spawn", () => {
    allOpen();
    for (const r of ROOM_IDS) {
      setActiveRoom(r);
      const seen = reachable(ROOMS[r].spawn, (x, y) => isBlocked(x, y) && tileAt(x, y) !== "b");
      for (const l of ROOMS[r].locations) expect(l.approach.some((p) => seen.has(`${p.x},${p.y}`)), `room ${r}: ${l.id}`).toBe(true);
      for (const side of Object.keys(ROOMS[r].exits) as Side[]) {
        expect(openings(side).some((p) => seen.has(`${p.x},${p.y}`)), `room ${r}: exit ${side}`).toBe(true);
      }
    }
  });

  it("a closed gate seals the onward exit but never the way back or the room's places", () => {
    for (const r of [2, 3, 4] as const) {
      setOpenGates([]);
      setActiveRoom(r);
      const gate = ROOMS[r].gate!;
      expect(lockedSides()).toEqual([gate]);
      const seen = reachable(ROOMS[r].spawn, (x, y) => isBlocked(x, y) || tileAt(x, y) === "b");
      expect(openings(gate).some((p) => seen.has(`${p.x},${p.y}`)), `room ${r} gate`).toBe(false);
      const back = (Object.keys(ROOMS[r].exits) as Side[]).find((s) => s !== gate)!;
      expect(openings(back).some((p) => seen.has(`${p.x},${p.y}`)), `room ${r} way back`).toBe(true);
      setOpenGates([r]);
      expect(lockedSides()).toEqual([]);
    }
  });

  it("each place belongs to one room", () => {
    expect(roomOf("tree")).toBe(1);
    expect(roomOf("ufu")).toBe(1);
    expect(roomOf("library")).toBe(1);
    expect(roomOf("noise")).toBe(2);
    expect(roomOf("forge")).toBe(3);
    expect(roomOf("temple")).toBe(4);
    expect(roomOf("tower")).toBe(4);
    expect(roomOf("chest")).toBe(5);
    expect(roomOf("sign")).toBe(5);
  });

  it("the Bosque needs the sword: bushes stand between the spawn and the gate", () => {
    setActiveRoom(2);
    setOpenGates([2]);
    const noBushes = reachable(ROOMS[2].spawn, (x, y) => isBlocked(x, y));
    const gateSide = openings("east");
    expect(gateSide.some((p) => noBushes.has(`${p.x},${p.y}`))).toBe(false);
  });
});
