create table if not exists public.allowed_guilds (
  guild_id text primary key,
  added_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.guild_settings (
  guild_id text primary key,
  minimum_account_age_days integer not null default 30,
  reaction_mode text not null default 'manual',
  reaction_channel_id text,
  reaction_emoji text,
  dm_message text not null default 'تم رفض تصويتك.

السبب:
عمر حسابك أقل من الحد الأدنى المسموح.

إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع إدارة السيرفر.',
  enabled boolean not null default true,
  warning_threshold integer not null default 2,
  updated_at timestamptz not null default now()
);

create table if not exists public.invite_cache (
  guild_id text not null,
  invite_code text not null,
  inviter_id text,
  uses integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (guild_id, invite_code)
);

create table if not exists public.invite_stats (
  guild_id text not null,
  user_id text not null,
  real_invites integer not null default 0,
  fake_invites integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (guild_id, user_id)
);

create table if not exists public.warnings (
  guild_id text not null,
  user_id text not null,
  count integer not null default 0,
  last_reason text,
  updated_at timestamptz not null default now(),
  primary key (guild_id, user_id)
);

create table if not exists public.blacklist (
  guild_id text not null,
  user_id text not null,
  reason text,
  added_by text not null,
  created_at timestamptz not null default now(),
  primary key (guild_id, user_id)
);
