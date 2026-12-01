-- Fix public contact-form submissions for an existing Supabase project.
-- Paste this entire file into Supabase -> SQL Editor -> Run.

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'email') = 'manpreetsirohi26@gmail.com', false);
$$;

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 5 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

drop policy if exists "messages send" on public.messages;
drop policy if exists "messages read" on public.messages;
drop policy if exists "messages delete" on public.messages;

create policy "messages send"
  on public.messages
  for insert
  to public
  with check (true);

create policy "messages read"
  on public.messages
  for select
  to authenticated
  using (public.is_admin());

create policy "messages delete"
  on public.messages
  for delete
  to authenticated
  using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant insert on public.messages to anon;
grant select, insert on public.messages to authenticated;
grant select, delete on public.messages to authenticated;

notify pgrst, 'reload schema';
