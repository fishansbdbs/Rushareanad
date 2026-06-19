-- Optional future Supabase schema for Rune Rush Arena.
-- Gameplay does not require Supabase. Do not store service-role keys in the client.

create table if not exists player_profiles (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 32),
  favorite_color text not null default '#41d9ff',
  favorite_ability text not null default 'blink-dash',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists player_stats (
  profile_id uuid primary key references player_profiles(id) on delete cascade,
  matches_played integer not null default 0,
  wins integer not null default 0,
  total_runes_collected integer not null default 0,
  total_golden_runes_collected integer not null default 0,
  highest_score integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists match_history (
  id uuid primary key default gen_random_uuid(),
  room_code text,
  arena_id text not null,
  modifier_id text not null,
  winner_profile_id uuid references player_profiles(id) on delete set null,
  final_scores jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists unlocked_cosmetics (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references player_profiles(id) on delete cascade,
  cosmetic_id text not null,
  unlocked_at timestamptz not null default now(),
  unique (profile_id, cosmetic_id)
);

create table if not exists patch_notes_remote_optional (
  version text primary key,
  title text not null,
  summary text not null,
  changes jsonb not null default '[]'::jsonb,
  published_at date not null default current_date,
  visible boolean not null default true
);

alter table player_profiles enable row level security;
alter table player_stats enable row level security;
alter table match_history enable row level security;
alter table unlocked_cosmetics enable row level security;
alter table patch_notes_remote_optional enable row level security;
