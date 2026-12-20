create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  data jsonb not null check (octet_length(data::text) <= 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index artworks_user_id_idx on public.artworks (user_id);

create function public.artworks_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger artworks_touch before update on public.artworks
  for each row execute function public.artworks_touch();

alter table public.artworks enable row level security;
create policy artworks_select on public.artworks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy artworks_insert on public.artworks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy artworks_update on public.artworks for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy artworks_delete on public.artworks for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.artworks from anon, authenticated;
grant select, insert, update, delete on public.artworks to authenticated;
