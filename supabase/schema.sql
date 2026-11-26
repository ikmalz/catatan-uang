-- =============================================================================
-- Catatan Uang (Student Expense Tracker) - Supabase PostgreSQL Schema & RLS
-- Jalankan file ini di Supabase Dashboard -> SQL Editor (aman dijalankan ulang)
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helper Function: auto-update kolom updated_at
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabel PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Tabel CATEGORIES
--    - user_id IS NULL     : kategori bawaan sistem (terbaca semua user login)
--    - user_id IS NOT NULL : kategori kustom milik user tertentu
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  nama text not null check (char_length(trim(nama)) > 0),
  ikon text not null default '📌',
  tipe text not null check (tipe in ('income', 'expense')),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists categories_default_nama_tipe_uidx
  on public.categories (lower(nama), tipe)
  where user_id is null;

create unique index if not exists categories_user_nama_tipe_uidx
  on public.categories (user_id, lower(nama), tipe)
  where user_id is not null;

create index if not exists categories_user_id_idx
  on public.categories (user_id);

-- -----------------------------------------------------------------------------
-- 4. Tabel TRANSACTIONS
-- -----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  tipe text not null check (tipe in ('income', 'expense')),
  jumlah numeric(14, 2) not null check (jumlah > 0),
  catatan text,
  tanggal date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_tanggal_idx
  on public.transactions (user_id, tanggal desc, created_at desc);

create index if not exists transactions_user_category_idx
  on public.transactions (user_id, category_id);

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Tabel BUDGETS
--    - category_id IS NULL     : budget bulanan keseluruhan
--    - category_id IS NOT NULL : budget per kategori untuk bulan terkait
-- -----------------------------------------------------------------------------
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bulan text not null check (bulan ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  category_id uuid references public.categories(id) on delete cascade,
  batas numeric(14, 2) not null check (batas > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists budgets_user_bulan_overall_uidx
  on public.budgets (user_id, bulan)
  where category_id is null;

create unique index if not exists budgets_user_bulan_cat_uidx
  on public.budgets (user_id, bulan, category_id)
  where category_id is not null;

create index if not exists budgets_user_bulan_idx
  on public.budgets (user_id, bulan);

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Trigger Otomatis Buat Profil Saat User Baru Mendaftar + Backfill
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nama'), ''),
      split_part(new.email, '@', 1),
      'Mahasiswa'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profil jika sudah ada akun yang terdaftar sebelum SQL ini dijalankan
insert into public.profiles (id, nama)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'nama'), ''),
    split_part(u.email, '@', 1),
    'Mahasiswa'
  )
from auth.users u
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 7. RPC Ringkasan Saldo Keseluruhan (Saldo = total pemasukan - total pengeluaran)
-- -----------------------------------------------------------------------------
create or replace function public.get_total_balance()
returns table (
  total_income numeric,
  total_expense numeric,
  saldo numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    coalesce(sum(case when tipe = 'income' then jumlah else 0 end), 0) as total_income,
    coalesce(sum(case when tipe = 'expense' then jumlah else 0 end), 0) as total_expense,
    coalesce(sum(case when tipe = 'income' then jumlah else -jumlah end), 0) as saldo
  from public.transactions
  where user_id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) & Policies per User
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- PROFILES policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- CATEGORIES policies (user dapat melihat kategori bawaan + kategori miliknya)
drop policy if exists "categories_select_visible" on public.categories;
create policy "categories_select_visible"
  on public.categories for select
  to authenticated
  using (user_id is null or auth.uid() = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
  on public.categories for insert
  to authenticated
  with check (auth.uid() = user_id and is_default = false);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
  on public.categories for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
  on public.categories for delete
  to authenticated
  using (auth.uid() = user_id);

-- TRANSACTIONS policies
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  to authenticated
  using (auth.uid() = user_id);

-- BUDGETS policies
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own"
  on public.budgets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own"
  on public.budgets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own"
  on public.budgets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own"
  on public.budgets for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 9. Seed Default Kategori Mahasiswa (Idempoten)
-- -----------------------------------------------------------------------------
insert into public.categories (user_id, nama, ikon, tipe, is_default)
values
  -- Pengeluaran
  (null, 'Makan', '🍽️', 'expense', true),
  (null, 'Transport', '🚌', 'expense', true),
  (null, 'Kos', '🏠', 'expense', true),
  (null, 'Kuliah', '📚', 'expense', true),
  (null, 'Hiburan', '🎮', 'expense', true),
  (null, 'Belanja', '🛍️', 'expense', true),
  (null, 'Kesehatan', '💊', 'expense', true),
  (null, 'Lainnya', '📌', 'expense', true),
  -- Pemasukan
  (null, 'Uang Saku', '💵', 'income', true),
  (null, 'Gaji / Freelance', '💼', 'income', true),
  (null, 'Beasiswa', '🎓', 'income', true),
  (null, 'Hadiah / Bonus', '🎁', 'income', true),
  (null, 'Lainnya', '💰', 'income', true)
on conflict do nothing;
