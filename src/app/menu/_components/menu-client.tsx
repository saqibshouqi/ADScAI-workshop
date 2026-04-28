"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/client";
import type { MenuItem, DietaryTag, Allergen } from "@/types";

type Cart = Record<string, number>;

const ALL_DIETARY_TAGS: { value: DietaryTag; label: string }[] = [
  { value: "veg", label: "Veg" },
  { value: "vegan", label: "Vegan" },
  { value: "halal", label: "Halal" },
];

const ALL_ALLERGENS: { value: Allergen; label: string }[] = [
  { value: "peanuts", label: "Peanuts" },
  { value: "gluten", label: "Gluten" },
  { value: "dairy", label: "Dairy" },
  { value: "eggs", label: "Eggs" },
  { value: "soy", label: "Soy" },
];

const DIETARY_BADGE_STYLE: Record<
  DietaryTag,
  { background: string; color: string }
> = {
  veg: { background: "#d1fae5", color: "#065f46" },
  vegan: { background: "#dcfce7", color: "#14532d" },
  halal: { background: "#dbeafe", color: "#1e40af" },
};

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

const categoryEmoji: Record<string, string> = {
  main: "🍛",
  drink: "🥤",
  snack: "🥟",
  dessert: "🍰",
};

export function MenuClient({ items }: { items: MenuItem[] }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [cart, setCart] = useState<Cart>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const [filterDietary, setFilterDietary] = useState<Set<DietaryTag>>(
    new Set(),
  );
  const [filterExcludeAllergens, setFilterExcludeAllergens] = useState<
    Set<Allergen>
  >(new Set());

  function toggleDietary(tag: DietaryTag) {
    setFilterDietary((prev) => {
      const next = new Set(prev);
      next.has(tag) ? next.delete(tag) : next.add(tag);
      return next;
    });
  }

  function toggleAllergen(allergen: Allergen) {
    setFilterExcludeAllergens((prev) => {
      const next = new Set(prev);
      next.has(allergen) ? next.delete(allergen) : next.add(allergen);
      return next;
    });
  }

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterDietary.size > 0) {
        if (
          ![...filterDietary].every((tag) => item.dietaryTags.includes(tag))
        ) {
          return false;
        }
      }
      if (filterExcludeAllergens.size > 0) {
        if (
          [...filterExcludeAllergens].some((a) => item.allergens.includes(a))
        ) {
          return false;
        }
      }
      return true;
    });
  }, [items, filterDietary, filterExcludeAllergens]);

  const byCategory = useMemo(() => {
    return filteredItems.reduce<Record<string, MenuItem[]>>((acc, item) => {
      (acc[item.category] ??= []).push(item);
      return acc;
    }, {});
  }, [filteredItems]);

  const totalCents = useMemo(() => {
    return items.reduce(
      (sum, item) => sum + (cart[item.id] ?? 0) * item.priceCents,
      0,
    );
  }, [items, cart]);

  const totalCount = Object.values(cart).reduce((a, b) => a + b, 0);

  function setQty(id: string, qty: number) {
    setSuccessId(null);
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  async function placeOrder() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: Object.entries(cart).map(([menuItemId, quantity]) => ({
            menuItemId,
            quantity,
          })),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed (${res.status})`);
      }
      const order = await res.json();
      setCart({});
      setSuccessId(order.id);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const loggedIn = !!session?.user;
  const hasFilters = filterDietary.size > 0 || filterExcludeAllergens.size > 0;

  return (
    <section>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.4rem" }}>Today's menu</h1>
        <p style={{ color: "var(--muted)", margin: 0, fontSize: "1rem" }}>
          Pre-order now — pick it up hot and skip the line.
        </p>
      </div>

      {/* Filter bar */}
      <div
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          padding: "1rem 1.1rem",
          marginBottom: "1.5rem",
          display: "flex",
          flexWrap: "wrap",
          gap: "1.25rem",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "var(--muted)",
              marginBottom: "0.5rem",
            }}
          >
            Dietary
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {ALL_DIETARY_TAGS.map(({ value, label }) => (
              <label
                key={value}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  cursor: "pointer",
                  fontSize: "0.875rem",
                  fontWeight: filterDietary.has(value) ? 600 : 400,
                }}
              >
                <input
                  type="checkbox"
                  checked={filterDietary.has(value)}
                  onChange={() => toggleDietary(value)}
                  style={{ cursor: "pointer" }}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div>
          <div
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "var(--muted)",
              marginBottom: "0.5rem",
            }}
          >
            Exclude allergens
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {ALL_ALLERGENS.map(({ value, label }) => (
              <label
                key={value}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  cursor: "pointer",
                  fontSize: "0.875rem",
                  fontWeight: filterExcludeAllergens.has(value) ? 600 : 400,
                }}
              >
                <input
                  type="checkbox"
                  checked={filterExcludeAllergens.has(value)}
                  onChange={() => toggleAllergen(value)}
                  style={{ cursor: "pointer" }}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {hasFilters && (
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: "0.8rem", padding: "0.3rem 0.7rem" }}
              onClick={() => {
                setFilterDietary(new Set());
                setFilterExcludeAllergens(new Set());
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {successId && (
        <div
          style={{
            background: "var(--success-soft)",
            border: "1px solid var(--success)",
            color: "var(--success)",
            padding: "0.85rem 1rem",
            borderRadius: "var(--radius)",
            marginBottom: "1.25rem",
            fontSize: "0.9rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <span>
            <strong>Order placed.</strong> We'll have it ready shortly.
          </span>
          <a
            href="/orders"
            className="btn btn-secondary"
            style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
          >
            View orders
          </a>
        </div>
      )}

      {error && (
        <div
          style={{
            background: "var(--danger-soft)",
            border: "1px solid var(--danger)",
            color: "var(--danger)",
            padding: "0.85rem 1rem",
            borderRadius: "var(--radius)",
            marginBottom: "1.25rem",
            fontSize: "0.9rem",
          }}
        >
          {error}
        </div>
      )}

      {Object.keys(byCategory).length === 0 && (
        <div
          style={{
            textAlign: "center",
            color: "var(--muted)",
            padding: "3rem 1rem",
            fontSize: "0.95rem",
          }}
        >
          No items match your filters.
        </div>
      )}

      {Object.entries(byCategory).map(([category, list]) => (
        <div key={category} style={{ marginBottom: "2.25rem" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              marginBottom: "0.85rem",
            }}
          >
            <span aria-hidden style={{ fontSize: "1.2rem" }}>
              {categoryEmoji[category] ?? "•"}
            </span>
            <h2
              style={{
                margin: 0,
                fontSize: "1.05rem",
                textTransform: "capitalize",
                fontWeight: 700,
              }}
            >
              {category}
            </h2>
            <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
              {list.length} items
            </span>
          </div>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "0.6rem",
            }}
          >
            {list.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <li
                  key={item.id}
                  className={item.available ? "card menu-item" : "card"}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                    padding: "1rem 1.1rem",
                    background: item.available
                      ? "var(--card)"
                      : "var(--card-alt)",
                    opacity: item.available ? 1 : 0.7,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "1rem" }}>
                      {item.name}
                    </div>
                    {item.description && (
                      <div
                        style={{
                          fontSize: "0.85rem",
                          color: "var(--muted)",
                          marginTop: 3,
                          lineHeight: 1.4,
                        }}
                      >
                        {item.description}
                      </div>
                    )}

                    {/* Dietary tag badges */}
                    {item.dietaryTags.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          gap: "0.35rem",
                          flexWrap: "wrap",
                          marginTop: 6,
                        }}
                      >
                        {item.dietaryTags.map((tag) => (
                          <span
                            key={tag}
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                              padding: "0.15rem 0.45rem",
                              borderRadius: 4,
                              ...DIETARY_BADGE_STYLE[tag],
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Allergen warning */}
                    {item.allergens.length > 0 && (
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "#b45309",
                          marginTop: 5,
                        }}
                      >
                        Contains: {item.allergens.join(", ")}
                      </div>
                    )}

                    {!item.available && (
                      <span
                        className="badge badge-soldout"
                        style={{ marginTop: 6 }}
                      >
                        Sold out
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.85rem",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontWeight: 600,
                        fontSize: "0.95rem",
                      }}
                    >
                      {formatPrice(item.priceCents)}
                    </span>
                    {item.available && qty === 0 && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          if (!loggedIn) {
                            router.push("/login");
                            return;
                          }
                          setQty(item.id, 1);
                        }}
                      >
                        Add
                      </button>
                    )}
                    {item.available && loggedIn && qty > 0 && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          background: "var(--card-alt)",
                          borderRadius: 8,
                          padding: "0.25rem 0.4rem",
                        }}
                      >
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => setQty(item.id, qty - 1)}
                          aria-label="Decrease"
                        >
                          −
                        </button>
                        <span
                          style={{
                            minWidth: 18,
                            textAlign: "center",
                            fontWeight: 600,
                            fontSize: "0.9rem",
                          }}
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => setQty(item.id, qty + 1)}
                          aria-label="Increase"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {totalCount > 0 && (
        <div
          style={{
            position: "sticky",
            bottom: "1rem",
            background: "#0f172a",
            color: "white",
            padding: "0.85rem 1rem 0.85rem 1.25rem",
            borderRadius: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            boxShadow: "var(--shadow-lg)",
            marginTop: "1.5rem",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}
          >
            <span
              aria-hidden
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "var(--brand)",
                fontSize: "0.85rem",
                fontWeight: 700,
              }}
            >
              {totalCount}
            </span>
            <div style={{ fontSize: "0.95rem" }}>
              <div
                style={{
                  fontSize: "0.75rem",
                  opacity: 0.7,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Your order
              </div>
              <strong
                style={{
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "1.05rem",
                }}
              >
                {formatPrice(totalCents)}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={placeOrder}
            disabled={submitting}
            className="btn btn-light"
          >
            {submitting ? "Placing…" : "Place order →"}
          </button>
        </div>
      )}
    </section>
  );
}
