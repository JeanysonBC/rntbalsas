create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create policy "Users can read their own roles"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The first account created becomes the administrator.
create or replace function public.assign_first_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.assign_first_admin() from public, anon, authenticated;

create trigger on_auth_user_created_assign_first_admin
after insert on auth.users
for each row execute function public.assign_first_admin();

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  available boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index menu_items_category_name_idx on public.menu_items (category, name);

grant select on public.menu_items to anon;
grant select, insert, update, delete on public.menu_items to authenticated;
grant all on public.menu_items to service_role;
alter table public.menu_items enable row level security;

create policy "Anyone can read menu items"
on public.menu_items for select to anon, authenticated
using (true);

create policy "Admins can add menu items"
on public.menu_items for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admins can update menu items"
on public.menu_items for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admins can delete menu items"
on public.menu_items for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

insert into public.menu_items (category, name, available) values
  ('Pratos Principais', 'Panelada', true),
  ('Pratos Principais', 'Chambaril', true),
  ('Pratos Principais', 'Assado de Panela', true),
  ('Pratos Principais', 'Carneiro ao Molho', false),
  ('Pratos Principais', 'Galinha Caipira', true),
  ('Pratos Principais', 'Bife acebolado', true),
  ('Pratos Principais', 'Bisteca acebolada', false),
  ('Pratos Principais', 'Bisteca ao molho', false),
  ('Pratos Principais', 'Carne cozida com batata', false),
  ('Pratos Principais', 'Carne de sol', false),
  ('Pratos Principais', 'Carne moída com legumes', false),
  ('Pratos Principais', 'Costela ao molho', false),
  ('Pratos Principais', 'Costela cozida', false),
  ('Pratos Principais', 'Creme de galinha', false),
  ('Pratos Principais', 'Feijoada', false),
  ('Pratos Principais', 'Fígado acebolado', true),
  ('Pratos Principais', 'Frango ao molho', false),
  ('Pratos Principais', 'Frango frito', true),
  ('Pratos Principais', 'Frango guisado', false),
  ('Pratos Principais', 'Galinha guisada', false),
  ('Pratos Principais', 'Linguiça caseira', false),
  ('Pratos Principais', 'Linguiça frita', false),
  ('Pratos Principais', 'Linguiça suína', false),
  ('Pratos Principais', 'Peixe', false),
  ('Pratos Principais', 'Peixe ao molho', false),
  ('Pratos Principais', 'Peixe frito', false),
  ('Pratos Principais', 'Porco frito', false),
  ('Pratos Principais', 'Porco guisado', false),
  ('Pratos Principais', 'Rabada', false),
  ('Pratos Principais', 'Rabada com batata', false),
  ('Pratos Principais', 'Rabada com macaxeira', false),
  ('Pratos Principais', 'Sarapatel', false),
  ('Pratos Principais', 'Sarapatel de carneiro', false),
  ('Pratos Principais', 'Sarapatel de porco', false),
  ('Pratos Principais', 'Strogonoff de frango', false),
  ('Acompanhamentos', 'Arroz Branco', true),
  ('Acompanhamentos', 'Arroz com Abóbora', true),
  ('Acompanhamentos', 'Arroz com Feijão (Baião de Dois)', false),
  ('Acompanhamentos', 'Arroz de cuxá', false),
  ('Acompanhamentos', 'Arroz com fava', false),
  ('Acompanhamentos', 'Feijão da terra', false),
  ('Acompanhamentos', 'Feijão Tropeiro', true),
  ('Acompanhamentos', 'Salada Verde', false),
  ('Acompanhamentos', 'Verduras Cozidas', false),
  ('Acompanhamentos', 'Farofa', false),
  ('Acompanhamentos', 'Pequi', true),
  ('Acompanhamentos', 'Frutas', false);