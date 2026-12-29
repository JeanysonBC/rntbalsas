import { supabase } from "@/integrations/supabase/client";

import type { MenuItem } from "./menu";

// Site estático: o cardápio é lido direto do Supabase pelo navegador (protegido por RLS).
export async function getMenuItems(): Promise<MenuItem[]> {
  const { data, error } = await supabase
    .from("menu_items")
    .select("id, category, name, available, updated_at")
    .order("name")
    .order("id");
  if (error) {
    console.error("Failed to load menu items", error);
    throw new Error("Não foi possível carregar o cardápio.");
  }
  return data;
}
