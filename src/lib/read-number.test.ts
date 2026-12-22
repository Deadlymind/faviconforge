import { describe, expect, it } from "vitest";
import { readNumber } from "./read-number";

describe("numbers as people type them", () => {
  it("takes a comma, any minus sign and the digits of other scripts", () => {
    expect(["12.5", " 12,5 ", "\u22127", "-7", "١٢٫٥", "۴۰", "६२", "৬২", "５０", "0"].map(readNumber)).toEqual([12.5, 12.5, -7, -7, 12.5, 40, 62, 62, 50, 0]);
  });

  it("says when it is none", () => {
    expect(["", "  ", "-", "twelve", "1,2,3", "Infinity"].map(readNumber)).toEqual([null, null, null, null, null, null]);
  });
});
