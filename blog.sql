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

alter table public.blog_posts
  add column if not exists slug text,
  add column if not exists focus_keyword text not null default '',
  add column if not exists experience_notes text[] not null default '{}',
  add column if not exists target_reader text not null default '',
  add column if not exists language text not null default 'English',
  add column if not exists meta_title text not null default '',
  add column if not exists meta_description text not null default '',
  add column if not exists category text not null default 'Digital Marketing',
  add column if not exists tags text[] not null default '{}',
  add column if not exists cover_alt text not null default '',
  add column if not exists outline text not null default '',
  add column if not exists outline_approved boolean not null default false,
  add column if not exists faqs jsonb not null default '[]'::jsonb,
  add column if not exists internal_links jsonb not null default '[]'::jsonb,
  add column if not exists facts_to_check jsonb not null default '[]'::jsonb,
  add column if not exists facts_checked boolean not null default false,
  add column if not exists hide_from_google boolean not null default false,
  add column if not exists status text not null default 'draft',
  add column if not exists scheduled_at timestamptz,
  add column if not exists author_name text not null default 'Manpreet Sirohi',
  add column if not exists published_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.blog_posts drop constraint if exists blog_posts_content_check;
alter table public.blog_posts drop constraint if exists blog_posts_status_check;
alter table public.blog_posts
  add constraint blog_posts_status_check check (status in ('draft','scheduled','published'));

with old_posts as (
  select id,
         trim(both '-' from regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g')) as base_slug,
         is_published
  from public.blog_posts
  where slug is null or slug = ''
), unique_slugs as (
  select id,
         array_to_string((regexp_split_to_array(base_slug, '-'))[1:6], '-') ||
         case when count(*) over (partition by base_slug) > 1 then '-' || id::text else '' end as new_slug,
         is_published
  from old_posts
)
update public.blog_posts posts
set slug = unique_slugs.new_slug,
    status = case when unique_slugs.is_published then 'published' else 'draft' end,
    published_at = case when unique_slugs.is_published then posts.created_at else null end
from unique_slugs
where posts.id = unique_slugs.id;

alter table public.blog_posts alter column slug set not null;
create unique index if not exists blog_posts_slug_unique on public.blog_posts (slug);
create index if not exists blog_posts_publication_order on public.blog_posts (is_published, published_at desc);

alter table public.blog_posts enable row level security;

drop policy if exists "blog posts published read" on public.blog_posts;
drop policy if exists "blog posts admin read" on public.blog_posts;
drop policy if exists "blog posts admin insert" on public.blog_posts;
drop policy if exists "blog posts admin update" on public.blog_posts;
drop policy if exists "blog posts admin delete" on public.blog_posts;

create policy "blog posts published read"
  on public.blog_posts for select to anon, authenticated
  using (
    is_published and (
      status = 'published' or
      (status = 'scheduled' and scheduled_at is not null and scheduled_at <= now())
    )
  );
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

create table if not exists public.blog_agent_settings (
  id boolean primary key default true check (id),
  auto_mode boolean not null default false,
  topics jsonb not null default '[]'::jsonb,
  target_reader text not null default '',
  language text not null default 'English',
  category text not null default 'Digital Marketing',
  auto_publish boolean not null default false,
  blogger_enabled boolean not null default false,
  blogger_blog_id text not null default '',
  last_run_at timestamptz,
  last_run_status text not null default '',
  last_run_message text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.blog_agent_settings
  add column if not exists auto_mode boolean not null default false,
  add column if not exists topics jsonb not null default '[]'::jsonb,
  add column if not exists target_reader text not null default '',
  add column if not exists language text not null default 'English',
  add column if not exists category text not null default 'Digital Marketing',
  add column if not exists auto_publish boolean not null default false,
  add column if not exists blogger_enabled boolean not null default false,
  add column if not exists blogger_blog_id text not null default '',
  add column if not exists last_run_at timestamptz,
  add column if not exists last_run_status text not null default '',
  add column if not exists last_run_message text not null default '',
  add column if not exists updated_at timestamptz not null default now();

insert into public.blog_agent_settings (
  id,
  auto_mode,
  topics,
  target_reader,
  language,
  category,
  auto_publish
) values (
  true,
  false,
  jsonb_build_array(
    'digital marketing for beginners',
    'social media content planning',
    'SEO keyword research for small websites',
    'YouTube SEO for new creators',
    'AI tools for content creation',
    'writing better AI prompts',
    'building a portfolio website',
    'portfolio projects for BCA students',
    'Instagram content strategy',
    'content calendar for small businesses',
    'personal branding for freelancers',
    'AI workflow for freelancers',
    'email marketing for beginners',
    'website analytics for beginners',
    'local SEO for small businesses',
    'AI chatbots for small businesses',
    'repurposing one idea into multiple posts',
    'lead generation through content',
    'Canva design workflow',
    'website copywriting basics',
    'learning digital marketing with AI'
  ),
  'Small business owners, creators and beginners who want practical digital marketing guidance.',
  'English',
  'Digital Marketing',
  false
) on conflict (id) do nothing;

alter table public.blog_agent_settings enable row level security;

drop policy if exists "blog agent settings admin read" on public.blog_agent_settings;
drop policy if exists "blog agent settings admin insert" on public.blog_agent_settings;
drop policy if exists "blog agent settings admin update" on public.blog_agent_settings;

create policy "blog agent settings admin read"
  on public.blog_agent_settings for select to authenticated
  using (public.is_admin());
create policy "blog agent settings admin insert"
  on public.blog_agent_settings for insert to authenticated
  with check (public.is_admin());
create policy "blog agent settings admin update"
  on public.blog_agent_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated, service_role;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
grant select, insert, update, delete on public.blog_posts to service_role;
grant usage, select on sequence public.blog_posts_id_seq to service_role;
grant select, insert, update on public.blog_agent_settings to authenticated;
grant select, insert, update, delete on public.blog_agent_settings to service_role;

notify pgrst, 'reload schema';
