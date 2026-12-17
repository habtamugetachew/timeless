create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null default 'Explorer'
    check (char_length(btrim(display_name)) between 2 and 80),
  profile_image_url text
    check (
      profile_image_url is null or
      (char_length(profile_image_url) <= 2048 and profile_image_url ~* '^https?://')
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.worlds (
  id text primary key,
  name text not null,
  era text not null,
  description text not null,
  classification text not null
    check (classification in ('Historical inspiration', 'Speculative fiction')),
  created_at timestamptz not null default now()
);

create table if not exists public.discoveries (
  id text primary key,
  world_id text not null references public.worlds (id) on delete restrict,
  title text not null,
  period text not null,
  civilization text not null,
  classification text not null
    check (classification in ('Historical context with fictional artifact', 'Speculative fiction')),
  content jsonb not null default '{}'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.user_journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  world_id text not null references public.worlds (id) on delete restrict,
  first_visited_at timestamptz,
  last_visited_at timestamptz,
  is_saved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, world_id),
  check (first_visited_at is null or last_visited_at is null or first_visited_at <= last_visited_at),
  check (is_saved or first_visited_at is not null or last_visited_at is not null)
);

create table if not exists public.saved_discoveries (
  user_id uuid not null references auth.users (id) on delete cascade,
  discovery_id text not null references public.discoveries (id) on delete cascade,
  discovered_at timestamptz not null default now(),
  primary key (user_id, discovery_id)
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  graphics_quality text not null default 'high'
    check (graphics_quality in ('low', 'medium', 'high')),
  sound_enabled boolean not null default true,
  ambient_volume numeric(3, 2) not null default 0.70
    check (ambient_volume between 0 and 1),
  mouse_sensitivity numeric(3, 1) not null default 1.0
    check (mouse_sensitivity between 0.4 and 2.0),
  movement_speed numeric(3, 1) not null default 1.0
    check (movement_speed between 0.5 and 1.8),
  invert_y boolean not null default false,
  reduce_motion boolean not null default false,
  updated_at timestamptz not null default now()
);

update public.user_settings set graphics_quality = 'high'
where graphics_quality = 'ultra';

alter table public.user_settings
  drop constraint if exists user_settings_graphics_quality_check;
alter table public.user_settings
  add constraint user_settings_graphics_quality_check
  check (graphics_quality in ('low', 'medium', 'high'));

create index if not exists user_journeys_user_visited_idx
  on public.user_journeys (user_id, last_visited_at desc);
create index if not exists saved_discoveries_user_saved_idx
  on public.saved_discoveries (user_id, discovered_at desc);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, display_name, created_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 'Explorer'),
    coalesce(new.created_at, now())
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_new_auth_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists journeys_updated_at on public.user_journeys;
create trigger journeys_updated_at
  before update on public.user_journeys
  for each row execute function public.set_updated_at();

drop trigger if exists settings_updated_at on public.user_settings;
create trigger settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.worlds enable row level security;
alter table public.discoveries enable row level security;
alter table public.user_journeys enable row level security;
alter table public.saved_discoveries enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "World catalog is readable" on public.worlds;
create policy "World catalog is readable"
  on public.worlds for select to anon, authenticated
  using (true);

drop policy if exists "Discovery catalog is readable" on public.discoveries;
create policy "Discovery catalog is readable"
  on public.discoveries for select to anon, authenticated
  using (true);

drop policy if exists "Users can read their own journeys" on public.user_journeys;
create policy "Users can read their own journeys"
  on public.user_journeys for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can create their own journeys" on public.user_journeys;
create policy "Users can create their own journeys"
  on public.user_journeys for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their own journeys" on public.user_journeys;
create policy "Users can update their own journeys"
  on public.user_journeys for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete their own journeys" on public.user_journeys;
create policy "Users can delete their own journeys"
  on public.user_journeys for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read their own saved discoveries" on public.saved_discoveries;
create policy "Users can read their own saved discoveries"
  on public.saved_discoveries for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can save discoveries to their own account" on public.saved_discoveries;
create policy "Users can save discoveries to their own account"
  on public.saved_discoveries for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can remove their own saved discoveries" on public.saved_discoveries;
create policy "Users can remove their own saved discoveries"
  on public.saved_discoveries for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read their own settings" on public.user_settings;
create policy "Users can read their own settings"
  on public.user_settings for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can create their own settings" on public.user_settings;
create policy "Users can create their own settings"
  on public.user_settings for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their own settings" on public.user_settings;
create policy "Users can update their own settings"
  on public.user_settings for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select on public.worlds, public.discoveries to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, profile_image_url) on public.profiles to authenticated;
grant select, insert, update, delete on public.user_journeys to authenticated;
grant select, insert, delete on public.saved_discoveries to authenticated;
grant select, insert, update on public.user_settings to authenticated;

create or replace function public.record_world_visit(p_world_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid := auth.uid();
  visit_time timestamptz := now();
begin
  if caller_id is null then
    raise exception using errcode = '28000', message = 'Authentication required';
  end if;

  insert into public.user_journeys (
    user_id, world_id, first_visited_at, last_visited_at, is_saved
  )
  values (caller_id, p_world_id, visit_time, visit_time, false)
  on conflict (user_id, world_id) do update
    set first_visited_at = coalesce(public.user_journeys.first_visited_at, excluded.first_visited_at),
        last_visited_at = excluded.last_visited_at;
end;
$$;

create or replace function public.unsave_journey(p_world_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid := auth.uid();
begin
  if caller_id is null then
    raise exception using errcode = '28000', message = 'Authentication required';
  end if;

  update public.user_journeys
    set is_saved = false
    where user_id = caller_id
      and world_id = p_world_id
      and (first_visited_at is not null or last_visited_at is not null);

  delete from public.user_journeys
    where user_id = caller_id
      and world_id = p_world_id
      and first_visited_at is null
      and last_visited_at is null;
end;
$$;

revoke all on function public.record_world_visit(text) from public;
revoke all on function public.unsave_journey(text) from public;
grant execute on function public.record_world_visit(text) to authenticated;
grant execute on function public.unsave_journey(text) to authenticated;

insert into public.worlds (id, name, era, description, classification) values
  ('kemet-sun-temple', 'Sanctum of the Solar Disc', 'New Kingdom Egypt', 'A historically inspired ancient Egyptian temple environment.', 'Historical inspiration'),
  ('medieval-castle-village', 'The Keep at Ashenford', 'High Middle Ages', 'A fictional European castle and village inspired by medieval life.', 'Historical inspiration'),
  ('industrial-revolution', 'The Foundry District', 'Industrial Revolution', 'A fictional industrial city inspired by 19th-century Britain.', 'Historical inspiration'),
  ('neo-heliopolis-2190', 'Neo-Heliopolis Citadel', 'Solaris Epoch', 'An imagined future civilization; speculative fiction.', 'Speculative fiction'),
  ('aether-chronos-rift', 'The Chronos Rift', 'Uncharted Continuum', 'An invented dimension outside recorded history.', 'Speculative fiction')
on conflict (id) do update set
  name = excluded.name,
  era = excluded.era,
  description = excluded.description,
  classification = excluded.classification;

insert into public.discoveries (
  id, world_id, title, period, civilization, classification, content, sources
) values
  (
    'solar-astrolabe', 'kemet-sun-temple', 'Solar Astrolabe of Heliopolis',
    'New Kingdom-inspired setting · c. 1550–1070 BCE', 'Ancient Egypt',
    'Historical context with fictional artifact',
    '{"description":"An imagined instrument inspired by ancient Egyptian sky observation.","fictional_story":"The instrument and its story are fictional."}'::jsonb,
    '[{"title":"Astronomy in Ancient Egypt","organization":"The Metropolitan Museum of Art","url":"https://www.metmuseum.org/toah/hd/astr/hd_astr.htm"}]'::jsonb
  ),
  (
    'foundation-stele', 'kemet-sun-temple', 'Stele of the Eternal Horizon',
    'New Kingdom-inspired setting · c. 1550–1070 BCE', 'Ancient Egypt',
    'Historical context with fictional artifact',
    '{"description":"A fictional carved monument inspired by Egyptian temple inscriptions.","fictional_story":"The stele and its inscription are fictional."}'::jsonb,
    '[{"title":"Egypt in the New Kingdom","organization":"The Metropolitan Museum of Art","url":"https://www.metmuseum.org/toah/hd/nking/hd_nking.htm"}]'::jsonb
  ),
  (
    'ankh-altar', 'kemet-sun-temple', 'Sanctuary Ankh Relic',
    'Ancient Egypt · used across multiple periods', 'Ancient Egypt',
    'Historical context with fictional artifact',
    '{"description":"A TIMELESS-created object drawing on the ancient ankh sign for life.","fictional_story":"This particular relic is fictional."}'::jsonb,
    '[{"title":"The ankh","organization":"The British Museum","url":"https://www.britishmuseum.org/collection/term/x30621"}]'::jsonb
  ),
  (
    'castle-seal', 'medieval-castle-village', 'The Castellan’s Seal',
    'High Middle Ages-inspired setting · 12th century', 'Medieval Europe',
    'Historical context with fictional artifact',
    '{"description":"A fictional wax seal styled after seals used on medieval documents.","fictional_story":"The seal, castle, and charter are invented."}'::jsonb,
    '[{"title":"Seal (heraldry)","organization":"Encyclopaedia Britannica","url":"https://www.britannica.com/topic/seal-heraldry"}]'::jsonb
  ),
  (
    'village-bell', 'medieval-castle-village', 'The Village Bell',
    'High Middle Ages-inspired setting · 12th century', 'Medieval Europe',
    'Historical context with fictional artifact',
    '{"description":"An imagined village bell inspired by community and religious traditions.","fictional_story":"The bell and village are fictional."}'::jsonb,
    '[{"title":"Bell","organization":"Encyclopaedia Britannica","url":"https://www.britannica.com/art/bell-music"}]'::jsonb
  ),
  (
    'steam-engine', 'industrial-revolution', 'Workshop Steam Engine',
    'Industrial Revolution · 18th–19th centuries', 'Industrial Britain (inspired setting)',
    'Historical context with fictional artifact',
    '{"description":"An educational composite model inspired by steam-powered machinery.","fictional_story":"The Foundry District and its engine are fictional composites."}'::jsonb,
    '[{"title":"World’s first industrial city","organization":"Science and Industry Museum","url":"https://www.scienceandindustrymuseum.org.uk/objects-and-stories/worlds-first-industrial-city"},{"title":"The first railways","organization":"Science and Industry Museum","url":"https://www.scienceandindustrymuseum.org.uk/objects-and-stories/first-railways"}]'::jsonb
  ),
  (
    'street-lamp', 'industrial-revolution', 'Gas Street Lamp',
    'Industrial Revolution · 19th century', 'Industrial Britain (inspired setting)',
    'Historical context with fictional artifact',
    '{"description":"A fictional street fixture inspired by the spread of gas lighting.","fictional_story":"The lamp and street are fictional."}'::jsonb,
    '[{"title":"Gas lighting","organization":"Encyclopaedia Britannica","url":"https://www.britannica.com/technology/gas-lighting"}]'::jsonb
  ),
  (
    'solar-oracle', 'neo-heliopolis-2190', 'Solar Oracle Node',
    'Imagined future · 2190 CE', 'Fictional future civilization', 'Speculative fiction',
    '{"description":"An imagined civic intelligence coordinating a city-wide solar grid.","fictional_story":"The technology and civilization are speculative fiction."}'::jsonb,
    '[]'::jsonb
  ),
  (
    'skyline-transit', 'neo-heliopolis-2190', 'Magnetic Skyway',
    'Imagined future · 2190 CE', 'Fictional future civilization', 'Speculative fiction',
    '{"description":"A conceptual transit line imagined above a future city.","fictional_story":"The transit system is speculative fiction."}'::jsonb,
    '[]'::jsonb
  ),
  (
    'rift-monolith', 'aether-chronos-rift', 'The Unwritten Monolith',
    'Outside recorded time · fictional setting', 'Imaginary dimension', 'Speculative fiction',
    '{"description":"A mysterious monument in a fictional dimension.","fictional_story":"The monument and setting are entirely fictional."}'::jsonb,
    '[]'::jsonb
  ),
  (
    'rift-keystone', 'aether-chronos-rift', 'Keystone of the Fourth Horizon',
    'Outside recorded time · fictional setting', 'Imaginary dimension', 'Speculative fiction',
    '{"description":"A suspended prism from an invented world beyond the recorded timeline.","fictional_story":"The keystone and origin are entirely fictional."}'::jsonb,
    '[]'::jsonb
  )
on conflict (id) do update set
  world_id = excluded.world_id,
  title = excluded.title,
  period = excluded.period,
  civilization = excluded.civilization,
  classification = excluded.classification,
  content = excluded.content,
  sources = excluded.sources;
