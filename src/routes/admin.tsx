import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, LogOut, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import logoAsset from "@/assets/logo-nosso-tempero.webp.asset.json";
import { MenuShareButtons } from "@/components/MenuShareButtons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth, useIsAdmin } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  buildDailyMenu,
  formatMenuDate,
  groupByCategory,
  menuDayKey,
  normalizeDishName,
  sortCategories,
  type MenuItem,
} from "@/lib/menu";
import { menuItemsQueryOptions } from "@/lib/menu-queries";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Área administrativa — Restaurante Nosso Tempero" },
      { name: "description", content: "Monte o cardápio do dia do Restaurante Nosso Tempero." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const NEW_CATEGORY = "__new__";

function CenteredMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      {children}
    </div>
  );
}

function AdminPage() {
  const navigate = useNavigate();
  const { loading, session } = useAuth();
  const userId = session?.user.id;
  const admin = useIsAdmin(userId);

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/auth" });
  }, [loading, session, navigate]);

  if (loading || !session || admin.isPending) {
    return (
      <CenteredMessage>
        <Loader2 className="size-6 animate-spin text-primary" aria-label="Carregando" />
      </CenteredMessage>
    );
  }

  if (admin.data !== true) {
    return (
      <CenteredMessage>
        <h1 className="text-2xl font-bold text-primary">Sem acesso</h1>
        <p className="max-w-sm text-muted-foreground">
          A conta {session.user.email} não tem permissão para alterar o cardápio.
        </p>
        <Button variant="outline" onClick={() => void supabase.auth.signOut()}>
          <LogOut aria-hidden="true" />
          Sair
        </Button>
      </CenteredMessage>
    );
  }

  return <AdminPanel email={session.user.email ?? ""} />;
}

function AdminPanel({ email }: { email: string }) {
  const queryClient = useQueryClient();
  const { data: items, isPending, isError } = useQuery(menuItemsQueryOptions);
  const [search, setSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [toDelete, setToDelete] = useState<MenuItem | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: menuItemsQueryOptions.queryKey });
  const onError = () => toast.error("Não foi possível salvar. Tente novamente.");

  const toggle = useMutation({
    mutationFn: async ({ id, available }: { id: string; available: boolean }) => {
      const { error } = await supabase
        .from("menu_items")
        .update({ available, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onMutate: ({ id, available }) => {
      queryClient.setQueryData(menuItemsQueryOptions.queryKey, (old) =>
        old?.map((item) => (item.id === id ? { ...item, available } : item)),
      );
    },
    onError,
    onSettled: refresh,
  });

  const clearAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("menu_items")
        .update({ available: false, updated_at: new Date().toISOString() })
        .eq("available", true);
      if (error) throw error;
    },
    onError,
    onSettled: refresh,
  });

  const add = useMutation({
    mutationFn: async (input: { name: string; category: string }) => {
      const { error } = await supabase
        .from("menu_items")
        .insert({ name: input.name, category: input.category, available: true });
      if (error) throw error;
    },
    onSuccess: (_data, input) => {
      toast.success(`${input.name} adicionado ao cardápio de hoje.`);
      setNewName("");
    },
    onError,
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("menu_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Prato excluído da lista."),
    onError,
    onSettled: refresh,
  });

  const allItems = items ?? [];
  const categories = sortCategories(allItems.map((item) => item.category));
  const selectedCategory = newCategory || categories[0] || NEW_CATEGORY;
  const query = normalizeDishName(search);
  const visible = query
    ? allItems.filter((item) => normalizeDishName(item.name).includes(query))
    : allItems;
  const sections = groupByCategory(visible);
  const dailyMenu = buildDailyMenu(allItems);
  const selectedCount = allItems.filter((item) => item.available).length;
  const today = new Date();

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    const name = newName.trim().replace(/\s+/g, " ");
    const category =
      selectedCategory === NEW_CATEGORY ? customCategory.trim().replace(/\s+/g, " ") : selectedCategory;
    if (!name || !category) {
      toast.error("Informe o nome do prato e a categoria.");
      return;
    }
    const exists = allItems.some(
      (item) =>
        normalizeDishName(item.name) === normalizeDishName(name) &&
        normalizeDishName(item.category) === normalizeDishName(category),
    );
    if (exists) {
      toast.error("Esse prato já está na lista.");
      return;
    }
    add.mutate({ name, category });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <img src={logoAsset.url} alt="" width={48} height={48} className="size-12 shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-primary">Área administrativa</h1>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/">
                <ExternalLink aria-hidden="true" />
                Ver site
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void supabase.auth.signOut()}>
              <LogOut aria-hidden="true" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-xl font-semibold">Adicionar prato à lista</h2>
            <form onSubmit={handleAdd} className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end">
              <div className="space-y-2">
                <Label htmlFor="new-dish">Nome do prato</Label>
                <Input
                  id="new-dish"
                  value={newName}
                  maxLength={80}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex.: Galinha ao molho pardo"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-category">Categoria</Label>
                <Select value={selectedCategory} onValueChange={setNewCategory}>
                  <SelectTrigger id="new-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                    <SelectItem value={NEW_CATEGORY}>Nova categoria…</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={add.isPending}>
                <Plus aria-hidden="true" />
                Adicionar
              </Button>
              {selectedCategory === NEW_CATEGORY ? (
                <div className="space-y-2 sm:col-span-3">
                  <Label htmlFor="custom-category">Nome da nova categoria</Label>
                  <Input
                    id="custom-category"
                    value={customCategory}
                    maxLength={40}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Ex.: Sobremesas"
                  />
                </div>
              ) : null}
            </form>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold">Cardápio do dia</h2>
                <p className="text-sm text-muted-foreground">
                  Marque o que será servido hoje. O site é atualizado na hora.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium" data-testid="selected-count">
                  {selectedCount} {selectedCount === 1 ? "selecionado" : "selecionados"}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={selectedCount === 0 || clearAll.isPending}
                  onClick={() => clearAll.mutate()}
                >
                  Desmarcar todos
                </Button>
              </div>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar prato"
                aria-label="Buscar prato"
                className="bg-card pl-9"
              />
            </div>

            {isPending ? (
              <p className="py-10 text-center text-muted-foreground">Carregando a lista…</p>
            ) : isError ? (
              <p className="py-10 text-center text-destructive">Não foi possível carregar a lista.</p>
            ) : sections.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">Nenhum prato encontrado.</p>
            ) : (
              sections.map((section) => (
                <div key={section.category} className="rounded-2xl border border-border bg-card p-5">
                  <h3 className="text-sm font-bold tracking-[0.15em] text-clay uppercase [font-family:var(--font-sans)]">
                    {section.category}
                  </h3>
                  <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
                    {section.items.map((item) => (
                      <li
                        key={item.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-dashed border-border py-1"
                      >
                        <label className="flex min-w-0 cursor-pointer items-center gap-3 py-2">
                          <Checkbox
                            checked={item.available}
                            onCheckedChange={(checked) =>
                              toggle.mutate({ id: item.id, available: checked === true })
                            }
                          />
                          <span className={item.available ? "truncate font-semibold" : "truncate"}>
                            {item.name}
                          </span>
                        </label>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Excluir ${item.name}`}
                          onClick={() => setToDelete(item)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-xl font-semibold">Imagem do cardápio</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Pronta para o Story do Instagram. No celular, toque em “Postar no Story” e escolha o
              Instagram.
            </p>
            <MenuShareButtons
              sections={dailyMenu}
              dateLabel={formatMenuDate(today)}
              fileDate={menuDayKey(today)}
              showPreview
            />
          </div>
        </aside>
      </main>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{toDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              O prato sai da lista de opções. Você pode adicioná-lo de novo quando quiser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toDelete) remove.mutate(toDelete.id);
                setToDelete(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
