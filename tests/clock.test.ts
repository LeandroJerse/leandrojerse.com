import { expect, it } from "vitest";
import { formatLocalTime } from "../src/lib/clock";

it("formats Uberlândia time regardless of the visitor time zone", () => {
  expect(formatLocalTime(new Date("2026-12-18T17:32:00Z"), "America/Sao_Paulo")).toBe("14:32");
  expect(formatLocalTime(new Date("2026-12-18T02:05:00Z"), "America/Sao_Paulo")).toBe("23:05");
});
