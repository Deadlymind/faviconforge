import { describe, expect, it } from "vitest";
import { anchorOf, faqGroups, howToAdd } from "./faq";

describe("places of the answers", () => {
  const all = faqGroups.flatMap(({ answers }) => answers.map(({ q }) => anchorOf(q)));

  it("gives every answer an address of its own", () => {
    expect(all.every((anchor) => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(anchor))).toBe(true);
    expect(new Set(all).size).toBe(all.length);
  });

  it("has the answer the home page leads to", () => {
    expect(anchorOf(howToAdd)).toBe("how-do-i-add-the-icons-to-my-site");
    expect(all).toContain(anchorOf(howToAdd));
  });
});
