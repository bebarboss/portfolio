-- Portfolio CMS: posts, Puck pages, admins, RLS and the media bucket.
-- Run once in the Supabase SQL editor (or `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Project posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  code text,                                   -- e.g. '01' (shown as Mission 01)
  title text not null,
  blurb text,
  cover_url text,
  workflow_url text,
  stack text[] not null default '{}',
  repo_url text,
  demo_url text,
  content jsonb not null default '{}'::jsonb,  -- Tiptap JSON
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_status_sort_idx on public.posts (status, sort_order);

-- Drag-and-drop page layouts (Puck data)
create table if not exists public.pages (
  slug text primary key,   -- 'home', 'about', ...
  draft jsonb,             -- Puck data not yet published
  published jsonb,         -- Puck data that the public site renders
  updated_at timestamptz not null default now()
);

-- updated_at trigger
create or replace function public.touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

drop trigger if exists pages_touch on public.pages;
create trigger pages_touch before update on public.pages
  for each row execute function public.touch_updated_at();

-- Admin e-mails
create table if not exists public.admins (email text primary key);

create or replace function public.is_admin() returns boolean as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$ language sql stable security definer set search_path = public;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.posts enable row level security;
alter table public.pages enable row level security;
alter table public.admins enable row level security;

-- posts: the public reads published posts only; admins can do everything
drop policy if exists "public read published posts" on public.posts;
create policy "public read published posts" on public.posts
  for select using (status = 'published' or public.is_admin());

drop policy if exists "admin write posts" on public.posts;
create policy "admin write posts" on public.posts
  for all using (public.is_admin()) with check (public.is_admin());

-- pages: anyone may read (the site only uses `published`); admins write
drop policy if exists "public read pages" on public.pages;
create policy "public read pages" on public.pages for select using (true);

drop policy if exists "admin write pages" on public.pages;
create policy "admin write pages" on public.pages
  for all using (public.is_admin()) with check (public.is_admin());

-- admins: no policy, so nobody reads it through the API (is_admin is security definer)

-- ---------------------------------------------------------------------------
-- Storage: public-read `media` bucket, admin-only writes
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists "media admin insert" on storage.objects;
create policy "media admin insert" on storage.objects
  for insert with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects
  for update using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects
  for delete using (bucket_id = 'media' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Add your admin e-mail (edit, then run):
-- insert into public.admins (email) values ('you@example.com') on conflict do nothing;
-- ---------------------------------------------------------------------------
