create table public.folio_resumes (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 content jsonb not null check (jsonb_typeof(content)='object' and octet_length(content::text)<=3000000),
 revision integer not null default 1,
 updated_at timestamptz not null default now()
);
create index folio_by_owner on public.folio_resumes(owner_id,updated_at desc);
alter table public.folio_resumes enable row level security;
revoke all on public.folio_resumes from public,anon,authenticated;
grant select,delete on public.folio_resumes to authenticated;
grant insert(content),update(content,revision,updated_at) on public.folio_resumes to authenticated;
create policy folio_private on public.folio_resumes for all to authenticated
 using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
