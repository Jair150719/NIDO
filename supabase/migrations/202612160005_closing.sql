-- Each former participant keeps their own minimal ledger. No joins to private sources.
create table public.closing_statements (
 person uuid references public.profiles on delete cascade,
 agreement uuid not null,closed_at timestamptz not null default now(),entries jsonb not null,
 primary key(person,agreement)
);
alter table public.closing_statements enable row level security;
revoke all on public.closing_statements from public,anon,authenticated;
grant select on public.closing_statements to authenticated;
create policy own_closure on public.closing_statements for select to authenticated using(person=auth.uid());
create function public.capture_closure() returns trigger language plpgsql security definer set search_path='' as $$
declare ledger jsonb;
begin
 if old.status='active' and new.status='closed' then
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
   'date',body->>'date','currency',body->>'currency','kind',body->>'kind',
   'amount',body->'amount','category',body->>'category','status',body->>'status',
   'paid',body->'paid','share',body->'share','confirmed',body->'confirmed')) order by created_at),'[]')
   into ledger from public.records where space=old.id and kind in ('entry','settlement');
  insert into public.closing_statements(person,agreement,entries)
   select person,old.id,ledger from public.couple_members where couple=old.couple;
 end if;
 return new;
end $$;
revoke all on function public.capture_closure() from public,anon,authenticated;
create trigger agreement_closed after update on public.financial_agreements for each row execute function public.capture_closure();
