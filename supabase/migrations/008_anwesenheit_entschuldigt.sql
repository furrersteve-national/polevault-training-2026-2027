-- Update 8: Anwesenheit mit drei Zuständen: da, entschuldigt, fehlt (unentschuldigt)
-- In Supabase: SQL Editor -> New query -> alles einfügen -> Run (einmalig)
-- Die alte Spalte «present» bleibt erhalten (present = status 'present').

alter table public.attendance add column if not exists status text;
update public.attendance set status = case when present then 'present' else 'absent' end where status is null;
alter table public.attendance alter column status set default 'present';
alter table public.attendance alter column status set not null;
do $$ begin
  alter table public.attendance add constraint attendance_status_check check (status in ('present', 'excused', 'absent'));
exception when duplicate_object then null; end $$;
