-- Copy of website form submissions (email sign-ups, claim, listing, enquiry,
-- RFQ and contact forms). Netlify Forms stays the primary store and sends the
-- email alert. Browsers may INSERT only: no SELECT, UPDATE or DELETE policy.
create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  form_name text not null check (form_name ~ '^[a-z][a-z0-9-]{1,59}$'),
  email text check (email is null or char_length(email) <= 254),
  page_path text check (page_path is null or char_length(page_path) <= 300),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 20000)
);
create index if not exists form_submissions_form_created on public.form_submissions (form_name, created_at desc);
alter table public.form_submissions enable row level security;
revoke all on table public.form_submissions from public, anon, authenticated;
grant insert (form_name, email, page_path, data) on table public.form_submissions to anon, authenticated;
drop policy if exists form_submissions_insert on public.form_submissions;
create policy form_submissions_insert on public.form_submissions for insert to anon, authenticated with check (true);
