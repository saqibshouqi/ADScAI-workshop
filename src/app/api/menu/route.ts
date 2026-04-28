import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/wrappers";
import { MenuService } from "@/lib/services/menu";
import type { DietaryTag, Allergen } from "@/types";

const VALID_DIETARY_TAGS = new Set<string>(["veg", "vegan", "halal"]);
const VALID_ALLERGENS = new Set<string>([
  "peanuts",
  "gluten",
  "dairy",
  "eggs",
  "soy",
]);

export const GET = withAuth(async (req) => {
  const { searchParams } = new URL(req.url);

  const dietaryParam = searchParams.get("dietary");
  const excludeAllergensParam = searchParams.get("excludeAllergens");

  const dietaryTags: DietaryTag[] = [];
  const excludeAllergens: Allergen[] = [];

  if (dietaryParam) {
    for (const tag of dietaryParam.split(",").map((t) => t.trim())) {
      if (!VALID_DIETARY_TAGS.has(tag)) {
        return NextResponse.json(
          {
            error: `Unknown dietary tag: "${tag}". Valid values: veg, vegan, halal`,
          },
          { status: 400 },
        );
      }
      dietaryTags.push(tag as DietaryTag);
    }
  }

  if (excludeAllergensParam) {
    for (const a of excludeAllergensParam.split(",").map((t) => t.trim())) {
      if (!VALID_ALLERGENS.has(a)) {
        return NextResponse.json(
          {
            error: `Unknown allergen: "${a}". Valid values: peanuts, gluten, dairy, eggs, soy`,
          },
          { status: 400 },
        );
      }
      excludeAllergens.push(a as Allergen);
    }
  }

  const items = await MenuService.list({
    dietaryTags: dietaryTags.length ? dietaryTags : undefined,
    allergens: excludeAllergens.length ? excludeAllergens : undefined,
  });

  return NextResponse.json(items);
});
