import { describe, expect, it } from "vitest";
import { classicIcon, workOf } from "./classic";
import { defaultDesign } from "./icon/types";
import { emptyWork } from "./icon/work";

// What the classic design writes on every visit, also when nobody has touched anything.
const design = {
  source: "text", text: "F", fontId: "inter", fontWeight: 900, textColor: "#ffffff", emoji: "🔥", bgMode: "gradient", bgColor: "#ff8a1f", bgColor2: "#e5380b", gradientAngle: 160, shape: "rounded", radius: 22, scale: 58,
  offsetX: 0, offsetY: 0, borderWidth: 0, borderColor: "#1b2233", small: { enabled: false, upTo: 16, firstLetter: false, noPadding: false, noBorder: false, bolder: false },
};
const app = { name: "My Site", shortName: "", themeColor: "#e5380b", backgroundColor: "#ffffff", display: "standalone", basePath: "/", includeSvg: true, useDefaultName: true };
const kept = (changes: object | null, site: object | null = {}) => (key: string) => {
  const part = key === "faviconforge:design:v1" ? changes && { ...design, ...changes } : key === "faviconforge:webapp:v1" ? site && { ...app, ...site } : null;
  return part && JSON.stringify(part);
};
const read = (changes: object | null, site?: object | null) => {
  const text = classicIcon(kept(changes, site));
  return text === null ? null : workOf(text);
};

describe("the icon of the classic design", () => {
  it("is nothing until somebody has changed something there", () => {
    expect([read(null, null), read({}), read({}, null), classicIcon(() => "{ torn")]).toEqual([null, null, null, null]);
    // Its uploaded picture is gone after a reload, and it shows the letter again.
    expect(read({ source: "image" })).toBeNull();
    // An older version did not say whether the name was an example.
    expect(read({}, { useDefaultName: undefined })).toBeNull();
  });

  it("comes over with everything both designs know", () => {
    const work = read({ text: "Q", bgMode: "solid", bgColor: "#101820", shape: "circle", scale: 74, small: { ...design.small, enabled: true, firstLetter: true } }, { name: "Quiet Quarry", useDefaultName: false, basePath: "/img/", themeColor: "#123456" });
    expect(work?.design).toMatchObject({ source: "text", text: "Q", bgColor: "#101820", shape: "circle", scale: 74, small: { enabled: true, firstLetter: true } });
    expect(work?.app).toMatchObject({ name: "Quiet Quarry", basePath: "/img/", themeColor: "#123456", startUrl: "/" });
    expect(work?.touches).toEqual(emptyWork.touches);
  });

  it("leaves the example name and the colour nobody chose to this design", () => {
    expect(read({ text: "Q" })?.app).toMatchObject({ name: "", themeColor: "" });
    // Somebody may really call a site like this.
    expect(read({ text: "Q" }, { useDefaultName: false })?.app.name).toBe("My Site");
    expect(read({ text: "Q" }, { useDefaultName: undefined })?.app.name).toBe("");
  });

  it("does not take our own beginning for a change", () => {
    const { source, text, bgMode, bgColor, bgColor2, gradientAngle, scale, borderColor } = defaultDesign;
    // Somebody who made exactly our first icon there has changed something all the same.
    expect(read({ source, text, bgMode, bgColor, bgColor2, gradientAngle, scale, borderColor })).not.toBeNull();
  });
});
