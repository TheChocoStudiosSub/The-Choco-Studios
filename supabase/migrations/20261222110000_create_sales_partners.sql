create table if not exists public.sales_partners (
  id uuid primary key default gen_random_uuid(),
  partner_code text not null unique,
  full_name text not null,
  role text not null default 'Official Sales Partner',
  whatsapp_number text not null,
  status text not null default 'AKTIF',
  joined_at text not null default 'Desember 2026',
  created_at timestamptz not null default now(),
  constraint sales_partners_status_check check (status in ('AKTIF', 'NONAKTIF'))
);

create index if not exists sales_partners_partner_code_lower_idx
  on public.sales_partners (lower(partner_code));
create index if not exists sales_partners_whatsapp_number_idx
  on public.sales_partners (whatsapp_number);

alter table public.sales_partners enable row level security;

revoke all on table public.sales_partners from public, anon, authenticated;
grant select on table public.sales_partners to anon, authenticated;
grant insert, update, delete on table public.sales_partners to authenticated;
grant select, insert, update, delete on table public.sales_partners to service_role;

drop policy if exists "sales partners public read" on public.sales_partners;
drop policy if exists "sales partners admin insert" on public.sales_partners;
drop policy if exists "sales partners admin update" on public.sales_partners;
drop policy if exists "sales partners admin delete" on public.sales_partners;

create policy "sales partners public read"
  on public.sales_partners
  for select
  to anon, authenticated
  using (true);

create policy "sales partners admin insert"
  on public.sales_partners
  for insert
  to authenticated
  with check ((select public.sales_is_admin()));

create policy "sales partners admin update"
  on public.sales_partners
  for update
  to authenticated
  using ((select public.sales_is_admin()))
  with check ((select public.sales_is_admin()));

create policy "sales partners admin delete"
  on public.sales_partners
  for delete
  to authenticated
  using ((select public.sales_is_admin()));

insert into public.sales_partners
  (partner_code, full_name, role, whatsapp_number, status, joined_at)
values
  ('TCS-001', 'Hani', 'Official Sales Partner', '6281252300632', 'AKTIF', 'Desember 2026'),
  ('TCS-002', 'Esti', 'Official Sales Partner', '6281915411734', 'AKTIF', 'Desember 2026'),
  ('TCS-003', 'Arif Hidayat', 'Official Sales Partner', '62895405019684', 'AKTIF', 'Desember 2026')
on conflict (partner_code) do update
set full_name = excluded.full_name,
    role = excluded.role,
    whatsapp_number = excluded.whatsapp_number,
    status = excluded.status,
    joined_at = excluded.joined_at;