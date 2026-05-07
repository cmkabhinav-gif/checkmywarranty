-- CheckMyWarranty schema bootstrap
-- Run this in your new Supabase project SQL editor.

create extension if not exists pgcrypto;

-- Updated-at helper trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- WARRANTIES
create table if not exists public.warranties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  provider text,
  category text not null default 'other',
  purchase_date date,
  expiry_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create index if not exists idx_warranties_user_id on public.warranties(user_id);
create index if not exists idx_warranties_expiry_date on public.warranties(expiry_date);

drop trigger if exists trg_warranties_updated_at on public.warranties;
create trigger trg_warranties_updated_at
before update on public.warranties
for each row execute function public.set_updated_at();

alter table public.warranties enable row level security;

drop policy if exists "warranties_select_own" on public.warranties;
create policy "warranties_select_own"
on public.warranties for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "warranties_insert_own" on public.warranties;
create policy "warranties_insert_own"
on public.warranties for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "warranties_update_own" on public.warranties;
create policy "warranties_update_own"
on public.warranties for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "warranties_delete_own" on public.warranties;
create policy "warranties_delete_own"
on public.warranties for delete
to authenticated
using (auth.uid() = user_id);

-- DOCUMENTS (used by warranty docs + vault docs)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  warranty_id uuid references public.warranties(id) on delete cascade,
  file_url text not null,
  document_type text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_documents_warranty_id on public.documents(warranty_id);

drop trigger if exists trg_documents_updated_at on public.documents;
create trigger trg_documents_updated_at
before update on public.documents
for each row execute function public.set_updated_at();

alter table public.documents enable row level security;

drop policy if exists "documents_select_own" on public.documents;
create policy "documents_select_own"
on public.documents for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "documents_insert_own" on public.documents;
create policy "documents_insert_own"
on public.documents for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "documents_update_own" on public.documents;
create policy "documents_update_own"
on public.documents for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "documents_delete_own" on public.documents;
create policy "documents_delete_own"
on public.documents for delete
to authenticated
using (auth.uid() = user_id);

-- REMINDERS
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  warranty_id uuid references public.warranties(id) on delete set null,
  reminder_date timestamptz not null,
  message text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create index if not exists idx_reminders_user_id on public.reminders(user_id);
create index if not exists idx_reminders_reminder_date on public.reminders(reminder_date);

drop trigger if exists trg_reminders_updated_at on public.reminders;
create trigger trg_reminders_updated_at
before update on public.reminders
for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;

drop policy if exists "reminders_select_own" on public.reminders;
create policy "reminders_select_own"
on public.reminders for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "reminders_insert_own" on public.reminders;
create policy "reminders_insert_own"
on public.reminders for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "reminders_update_own" on public.reminders;
create policy "reminders_update_own"
on public.reminders for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "reminders_delete_own" on public.reminders;
create policy "reminders_delete_own"
on public.reminders for delete
to authenticated
using (auth.uid() = user_id);

-- STORAGE (documents bucket)
insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

drop policy if exists "storage_documents_select_public" on storage.objects;
create policy "storage_documents_select_public"
on storage.objects for select
to public
using (bucket_id = 'documents');

drop policy if exists "storage_documents_insert_own" on storage.objects;
create policy "storage_documents_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "storage_documents_update_own" on storage.objects;
create policy "storage_documents_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "storage_documents_delete_own" on storage.objects;
create policy "storage_documents_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);
