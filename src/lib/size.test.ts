import { describe, expect, it } from "vitest";
import { readableSize } from "@/kit/save";
import { englishSize } from "./size";

describe("a size in English", () => {
  it("is the one that an English browser writes", () => {
    const sizes = [0, 677, 999, 1000, 1615, 7344, 12801, 15086];
    expect(sizes.map(englishSize)).toEqual(["0 B", "677 B", "999 B", "1 KB", "1.6 KB", "7.3 KB", "13 KB", "15 KB"]);
    expect(sizes.map(readableSize)).toEqual(sizes.map(englishSize));
  });
});
