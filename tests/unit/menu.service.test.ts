import { describe, it, expect } from "vitest";
import { MenuService } from "@/lib/services/menu";
import type { MenuItem } from "@/types";

function makeItem(
  overrides: Partial<MenuItem> & Pick<MenuItem, "id">,
): MenuItem {
  return {
    name: "Test Item",
    description: null,
    priceCents: 100,
    category: "main",
    available: true,
    dietaryTags: [],
    allergens: [],
    ...overrides,
  };
}

const biryani = makeItem({ id: "a", dietaryTags: ["halal"], allergens: [] });
const paneer = makeItem({
  id: "b",
  dietaryTags: ["veg"],
  allergens: ["dairy"],
});
const dosa = makeItem({
  id: "c",
  dietaryTags: ["veg", "vegan"],
  allergens: [],
});
const samosa = makeItem({
  id: "d",
  dietaryTags: ["veg"],
  allergens: ["gluten", "peanuts"],
});
const chai = makeItem({ id: "e", dietaryTags: ["veg"], allergens: ["dairy"] });
const fishCurry = makeItem({
  id: "f",
  available: false,
  dietaryTags: [],
  allergens: [],
});

const ALL = [biryani, paneer, dosa, samosa, chai, fishCurry];

describe("MenuService.listAvailable", () => {
  it("filters out unavailable items", () => {
    const items = MenuService.listAvailable([
      {
        id: "a",
        available: true,
        name: "biryani",
        priceCents: 350,
        category: "main",
      },
      {
        id: "b",
        available: false,
        name: "tea",
        priceCents: 50,
        category: "drink",
      },
    ]);
    expect(items.map((i) => i.id)).toEqual(["a"]);
  });
});

describe("MenuService.filterItems — dietary tags", () => {
  it("returns all items when no filter is applied", () => {
    const result = MenuService.filterItems(ALL, {});
    expect(result).toHaveLength(ALL.length);
  });

  it("returns only veg items when dietary=veg", () => {
    const result = MenuService.filterItems(ALL, { dietaryTags: ["veg"] });
    expect(result.map((i) => i.id)).toEqual(
      expect.arrayContaining(["b", "c", "d", "e"]),
    );
    expect(result.find((i) => i.id === "a")).toBeUndefined(); // halal-only
  });

  it("returns only veg+vegan items when both tags required", () => {
    const result = MenuService.filterItems(ALL, {
      dietaryTags: ["veg", "vegan"],
    });
    expect(result.map((i) => i.id)).toEqual(["c"]); // only dosa has both
  });

  it("returns only halal items when dietary=halal", () => {
    const result = MenuService.filterItems(ALL, { dietaryTags: ["halal"] });
    expect(result.map((i) => i.id)).toEqual(["a"]);
  });

  it("returns empty array when no items match the dietary filter", () => {
    const result = MenuService.filterItems(ALL, {
      dietaryTags: ["vegan", "halal"],
    });
    expect(result).toHaveLength(0);
  });
});

describe("MenuService.filterItems — allergen exclusion", () => {
  it("excludes items containing peanuts", () => {
    const result = MenuService.filterItems(ALL, { allergens: ["peanuts"] });
    expect(result.find((i) => i.id === "d")).toBeUndefined(); // samosa has peanuts
    expect(result.find((i) => i.id === "a")).toBeDefined(); // biryani is safe
  });

  it("excludes items containing dairy", () => {
    const result = MenuService.filterItems(ALL, { allergens: ["dairy"] });
    const ids = result.map((i) => i.id);
    expect(ids).not.toContain("b"); // paneer has dairy
    expect(ids).not.toContain("e"); // chai has dairy
    expect(ids).toContain("a"); // biryani is dairy-free
  });

  it("excludes items matching any excluded allergen", () => {
    const result = MenuService.filterItems(ALL, {
      allergens: ["peanuts", "dairy"],
    });
    const ids = result.map((i) => i.id);
    expect(ids).not.toContain("b"); // dairy
    expect(ids).not.toContain("d"); // peanuts
    expect(ids).not.toContain("e"); // dairy
  });
});

describe("MenuService.filterItems — combined filters", () => {
  it("applies dietary and allergen filters together", () => {
    // veg items that have no dairy
    const result = MenuService.filterItems(ALL, {
      dietaryTags: ["veg"],
      allergens: ["dairy"],
    });
    const ids = result.map((i) => i.id);
    expect(ids).toContain("c"); // dosa: veg+vegan, no allergens
    expect(ids).toContain("d"); // samosa: veg, no dairy
    expect(ids).not.toContain("b"); // paneer: veg but has dairy
    expect(ids).not.toContain("e"); // chai: veg but has dairy
    expect(ids).not.toContain("a"); // biryani: not veg
  });
});
