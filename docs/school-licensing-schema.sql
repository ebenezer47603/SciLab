create extension if not exists pgcrypto;

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  school_id text unique not null,
  school_name text not null,
  district text not null,
  official_email text not null,
  contact_name text not null,
  access_key_hash text not null,
  plan text not null default 'free' check (plan in ('free','premium')),
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  premium_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.school_payments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique not null,
  school_id text not null references public.schools(school_id) on delete cascade,
  payment_reference text not null,
  amount_rwf integer not null check (amount_rwf = 20000),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create index if not exists school_payments_school_status_idx on public.school_payments (school_id, status);

alter table public.schools enable row level security;
alter table public.school_payments enable row level security;
-- No public policies: all access is through server-side Vercel functions using
-- the Supabase service-role key. Never place that key in client-side code.

create unique index if not exists school_payments_school_reference_unique
  on public.school_payments (school_id, payment_reference);
