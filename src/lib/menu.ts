export type MenuItem = {
  id: string;
  category: string;
  name: string;
  available: boolean;
  updated_at: string;
};

export type MenuSection = { category: string; items: MenuItem[] };

// Categories from the restaurant's original list come first, in this order.
const CATEGORY_ORDER = ["Pratos Principais", "Acompanhamentos"];
const MENU_TIME_ZONE = "America/Fortaleza";

function categoryRank(category: string): number {
  const index = CATEGORY_ORDER.indexOf(category);
  return index === -1 ? CATEGORY_ORDER.length : index;
}

export function sortCategories(categories: string[]): string[] {
  return [...new Set(categories)].sort(
    (a, b) => categoryRank(a) - categoryRank(b) || a.localeCompare(b, "pt-BR"),
  );
}

export function groupByCategory(items: MenuItem[]): MenuSection[] {
  return sortCategories(items.map((item) => item.category)).map((category) => ({
    category,
    items: items
      .filter((item) => item.category === category)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
  }));
}

/** The menu of the day: only the dishes selected in the admin area, grouped by category. */
export function buildDailyMenu(items: MenuItem[]): MenuSection[] {
  return groupByCategory(items.filter((item) => item.available));
}

export function lastUpdated(items: MenuItem[]): Date | null {
  let latest = 0;
  for (const item of items) {
    const time = Date.parse(item.updated_at);
    if (!Number.isNaN(time) && time > latest) latest = time;
  }
  return latest > 0 ? new Date(latest) : null;
}

export function formatMenuDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: MENU_TIME_ZONE,
  }).format(date);
}

export function menuDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: MENU_TIME_ZONE,
  }).format(date);
}

export function normalizeDishName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}
