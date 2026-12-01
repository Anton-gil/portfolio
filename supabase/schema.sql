-- Run this once in the Supabase SQL editor.
-- Row level security is on with no policies, so only the server's service role key can read or write.

create table if not exists projects (
  id uuid primary key,
  slug text not null unique,
  title text not null,
  tagline text not null default '',
  description text not null default '',
  tags text[] not null default '{}',
  year int,
  link text,
  repo text,
  image text,
  color text not null default '#7F77DD',
  hidden boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists posts (
  id uuid primary key,
  url text not null unique,
  text text not null default '',
  images text[] not null default '{}',
  likes int not null default 0,
  comments int not null default 0,
  shared jsonb,
  posted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Brings a posts table made by an older version of this file up to date. Safe to run again.
alter table posts add column if not exists images text[] not null default '{}';
alter table posts add column if not exists likes int not null default 0;
alter table posts add column if not exists comments int not null default 0;
alter table posts add column if not exists shared jsonb;
alter table posts alter column text set default '';
alter table posts drop column if exists image;

create table if not exists tokens (
  id uuid primary key,
  name text not null,
  hash text not null unique,
  scopes text[] not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- Small site-wide settings, stored as JSON. The editor's skill list lives under the key 'skills'.
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Page views for the editor's Visitors tab. Place and network come from Cloudflare; no IP addresses are kept.
create table if not exists visits (
  id uuid primary key,
  visitor text not null,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  path text not null,
  referrer text,
  campaign text,
  country text,
  region text,
  city text,
  org text,
  device text,
  browser text,
  os text,
  screen text,
  lang text,
  seconds int not null default 0,
  sections text[] not null default '{}',
  events text[] not null default '{}'
);
create index if not exists visits_started_at on visits (started_at desc);

alter table projects enable row level security;
alter table posts enable row level security;
alter table tokens enable row level security;
alter table settings enable row level security;
alter table visits enable row level security;

-- Public bucket for project images.
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do nothing;
