import { prisma } from "@/lib/prisma";
import type { DietaryTag, Allergen, MenuItem } from "@/types";

export type MenuFilter = {
  dietaryTags?: DietaryTag[];
  allergens?: Allergen[]; // allergens to exclude
};

type RawMenuRow = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  category: string;
  available: boolean;
  dietaryTags: string;
  allergens: string;
  createdAt: Date;
  updatedAt: Date;
};

function parseRow(row: RawMenuRow): MenuItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    priceCents: row.priceCents,
    category: row.category,
    available: row.available,
    dietaryTags: JSON.parse(row.dietaryTags) as DietaryTag[],
    allergens: JSON.parse(row.allergens) as Allergen[],
  };
}

function applyFilter(items: MenuItem[], filter: MenuFilter): MenuItem[] {
  return items.filter((item) => {
    if (filter.dietaryTags?.length) {
      if (!filter.dietaryTags.every((tag) => item.dietaryTags.includes(tag))) {
        return false;
      }
    }
    if (filter.allergens?.length) {
      if (filter.allergens.some((a) => item.allergens.includes(a))) {
        return false;
      }
    }
    return true;
  });
}

export class MenuService {
  static async list(filter: MenuFilter = {}) {
    const rows = await prisma.menuItem.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return applyFilter((rows as RawMenuRow[]).map(parseRow), filter);
  }

  static async listAvailableFromDb(filter: MenuFilter = {}) {
    const rows = await prisma.menuItem.findMany({
      where: { available: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return applyFilter((rows as RawMenuRow[]).map(parseRow), filter);
  }

  static listAvailable<T extends { available: boolean }>(items: T[]): T[] {
    return items.filter((i) => i.available);
  }

  static filterItems(items: MenuItem[], filter: MenuFilter): MenuItem[] {
    return applyFilter(items, filter);
  }
}
