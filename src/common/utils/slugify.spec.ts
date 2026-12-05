import { slugify } from "./slugify.js";

describe("slugify", () => {
  it.each([
    [["AW", "Boot", "03", "Men"], "aw-boot-03-men"],
    [["SS", "Dakota", "D 22", "Women"], "ss-dakota-d-22-women"],
    [["Città  Élan"], "citta-elan"],
    [["--Heel / Height!!"], "heel-height"],
    [["A", 401], "a-401"],
    [[""], ""],
  ])("slugify(%j) → %s", (parts, expected) => {
    expect(slugify(...(parts as (string | number)[]))).toBe(expected);
  });
});
