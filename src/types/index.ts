export type MenuCategory = "main" | "drink" | "snack";

export type OrderStatus = "pending" | "ready" | "picked_up";

export type CreateOrderInput = {
  items: Array<{ menuItemId: string; quantity: number }>;
  notes?: string;
};

export type DietaryTag = "veg" | "vegan" | "halal";

export type Allergen = "peanuts" | "gluten" | "dairy" | "eggs" | "soy";

export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  category: string;
  available: boolean;
  dietaryTags: DietaryTag[];
  allergens: Allergen[];
};
