create type public.changelog_kind as enum ('MAJOR', 'MINOR', 'PATCH', 'NEXT');
create type public.changelog_category as enum ('Added', 'Changed', 'Fixed', 'Performance', 'Security');

create table public.changelog_releases (
  id          uuid primary key default gen_random_uuid(),
  version     text not null unique,
  kind        public.changelog_kind not null,
  summary     text not null,
  released_at date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint version_format check (version = 'Unreleased' or version ~ '^v\d+\.\d+\.\d+$'),
  -- 'Unreleased' wajib bertipe NEXT dan tanpa tanggal; rilis lain wajib bertanggal
  constraint unreleased_consistency check (
    (version = 'Unreleased') = (released_at is null)
    and (version = 'Unreleased') = (kind = 'NEXT')
  )
);

create table public.changelog_entries (
  id         uuid primary key default gen_random_uuid(),
  release_id uuid not null references public.changelog_releases(id) on delete cascade,
  category   public.changelog_category not null,
  text       text not null,
  ref        text check (ref is null or ref ~ '^#\d+$'),
  position   int not null default 0,
  created_at timestamptz not null default now(),

  unique (release_id, position)
);

-- updated_at otomatis
create function public.set_updated_at() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger changelog_releases_set_updated_at
before update on public.changelog_releases
for each row execute function public.set_updated_at();

alter table public.changelog_releases enable row level security;
alter table public.changelog_entries  enable row level security;

create policy "changelog_releases_public_read"
  on public.changelog_releases for select
  to anon, authenticated
  using (true);

create policy "changelog_entries_public_read"
  on public.changelog_entries for select
  to anon, authenticated
  using (true);

revoke all on public.changelog_releases, public.changelog_entries from anon, authenticated;
grant select on public.changelog_releases, public.changelog_entries to anon, authenticated;
grant select, insert, update, delete on public.changelog_releases, public.changelog_entries to service_role;
