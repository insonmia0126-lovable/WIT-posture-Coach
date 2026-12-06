import { describe, expect, it } from "vitest";
import { isGuideComplete, POSTURE_GUIDE_ITEMS } from "./postureGuideItems";

describe("posture guide", () => {
  it("requires every item to be checked", () => {
    const all = Object.fromEntries(POSTURE_GUIDE_ITEMS.map((item) => [item.id, true]));
    expect(isGuideComplete(all)).toBe(true);
    expect(isGuideComplete({})).toBe(false);
    expect(isGuideComplete({ ...all, [POSTURE_GUIDE_ITEMS[0].id]: false })).toBe(false);
  });

  it("uses unique item ids", () => {
    const ids = POSTURE_GUIDE_ITEMS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
