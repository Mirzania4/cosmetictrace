alter table public.profiles
  add column role public.app_role;

update public.profiles p
set role = case
  when exists (
    select 1 from public.user_roles r
    where r.user_id = p.id and r.role = 'admin'
  ) then 'admin'::public.app_role
  else 'produsen'::public.app_role
end;

insert into public.user_roles (user_id, role)
select p.id, 'produsen'::public.app_role
from public.profiles p
where not exists (
  select 1 from public.user_roles r where r.user_id = p.id
);

alter table public.profiles
  alter column role set default 'produsen',
  alter column role set not null;

grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, company_name) on public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));

drop policy if exists "own profile update" on public.profiles;
create policy "own profile update"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, company_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'company_name', ''),
    'produsen'
  );
  insert into public.user_roles (user_id, role) values (new.id, 'produsen');
  return new;
end;
$$;
