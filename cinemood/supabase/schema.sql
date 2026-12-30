-- CineMood accounts. Paste this into the Supabase SQL editor and run it once.
--
-- The website's key is public, so these rules are the real security:
-- the database itself decides who can read and change each row.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  film_id text not null check (char_length(film_id) <= 60),
  stars numeric(2,1) check (stars between 0.5 and 5 and stars * 2 = floor(stars * 2)),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index reviews_newest on public.reviews (created_at desc);
create index reviews_author on public.reviews (author);

create table public.follows (
  follower uuid not null default auth.uid() references public.profiles on delete cascade,
  followed uuid not null references public.profiles on delete cascade,
  primary key (follower, followed),
  check (follower <> followed)
);

-- Reports go in, but nobody can read them from the website. See them in the dashboard.
create table public.reports (
  review uuid not null references public.reviews on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review, reporter)
);

alter table public.profiles enable row level security;
alter table public.reviews  enable row level security;
alter table public.follows  enable row level security;
alter table public.reports  enable row level security;

create policy "Anyone can see usernames"        on public.profiles for select using (true);
create policy "Anyone can read reviews"         on public.reviews  for select using (true);
create policy "People post as themselves"       on public.reviews  for insert to authenticated with check (author = (select auth.uid()));
create policy "People delete their own reviews" on public.reviews  for delete to authenticated using (author = (select auth.uid()));
create policy "People see who they follow"      on public.follows  for select to authenticated using (follower = (select auth.uid()));
create policy "People follow as themselves"     on public.follows  for insert to authenticated with check (follower = (select auth.uid()));
create policy "People unfollow as themselves"   on public.follows  for delete to authenticated using (follower = (select auth.uid()));
create policy "People report as themselves"     on public.reports  for insert to authenticated with check (reporter = (select auth.uid()));

-- Start from nothing, then allow only what the site uses. Naming the columns
-- means nobody can send a fake author or date.
revoke all on public.profiles, public.reviews, public.follows, public.reports from anon, authenticated;
grant select on public.profiles, public.reviews to anon, authenticated;
grant insert (film_id, stars, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant select, delete on public.follows to authenticated;
grant insert (followed) on public.follows to authenticated;
grant insert (review) on public.reports to authenticated;

-- Make a profile whenever someone signs up.
create function public.add_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username) values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end $$;
create trigger on_sign_up after insert on auth.users for each row execute function public.add_profile();

-- Let people delete their account and everything they posted.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.add_profile(), public.delete_account() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;
