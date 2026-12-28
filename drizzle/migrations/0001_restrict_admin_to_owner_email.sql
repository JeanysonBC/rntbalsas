drop trigger if exists on_auth_user_created_assign_first_admin on auth.users;
drop function if exists public.assign_first_admin();

-- Only the restaurant owner's account may manage the menu.
create or replace function public.assign_owner_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(new.email) = 'jeanysonbc@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.assign_owner_admin() from public, anon, authenticated;

create trigger on_auth_user_created_assign_owner_admin
after insert on auth.users
for each row execute function public.assign_owner_admin();