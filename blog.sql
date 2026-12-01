-- Run this once in Supabase -> SQL Editor to enable portfolio blog posts.

create table if not exists public.blog_posts (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 120),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  content text not null check (char_length(content) between 1 and 10000),
  cover_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.blog_posts enable row level security;

drop policy if exists "blog posts published read" on public.blog_posts;
drop policy if exists "blog posts admin read" on public.blog_posts;
drop policy if exists "blog posts admin insert" on public.blog_posts;
drop policy if exists "blog posts admin update" on public.blog_posts;
drop policy if exists "blog posts admin delete" on public.blog_posts;

create policy "blog posts published read"
  on public.blog_posts for select to anon, authenticated
  using (is_published);
create policy "blog posts admin read"
  on public.blog_posts for select to authenticated
  using (public.is_admin());
create policy "blog posts admin insert"
  on public.blog_posts for insert to authenticated
  with check (public.is_admin());
create policy "blog posts admin update"
  on public.blog_posts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "blog posts admin delete"
  on public.blog_posts for delete to authenticated
  using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

notify pgrst, 'reload schema';
