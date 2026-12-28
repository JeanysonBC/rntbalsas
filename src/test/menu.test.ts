import { describe, expect, it } from "vitest";

import { buildDailyMenu, type MenuItem } from "@/lib/menu";

function item(category: string, name: string, available: boolean): MenuItem {
  return { id: `${category}-${name}`, category, name, available, updated_at: "2026-12-28T12:00:00Z" };
}

describe("buildDailyMenu", () => {
  it("shows only the dishes selected in the admin list, main dishes first", () => {
    const menu = buildDailyMenu([
      item("Acompanhamentos", "Pequi", true),
      item("Acompanhamentos", "Farofa", false),
      item("Pratos Principais", "Panelada", true),
      item("Pratos Principais", "Feijoada", false),
      item("Pratos Principais", "Chambaril", true),
    ]);

    expect(menu.map((s) => [s.category, s.items.map((i) => i.name)])).toEqual([
      ["Pratos Principais", ["Chambaril", "Panelada"]],
      ["Acompanhamentos", ["Pequi"]],
    ]);
  });
});
