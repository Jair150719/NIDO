-- Only the worker may consume this queue. No user-generated content in the payload.
create table public.push_queue (
 record uuid primary key references public.records on delete cascade,
 due timestamptz not null, queued_at timestamptz not null default now()
);
alter table public.push_queue enable row level security;
revoke all on public.push_queue from public,anon,authenticated;
create index on public.push_queue(due);
create function public.enqueue_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.kind in ('message','letter','event') then
  insert into public.push_queue(record,due) values(new.id,coalesce(new.unlock,now()));
 end if;
 return new;
end $$;
revoke all on function public.enqueue_notice() from public,anon,authenticated;
create trigger notify_record after insert on public.records for each row execute function public.enqueue_notice();
create function public.take_notices() returns table(token text) language sql security definer set search_path='' as $$
 with claimed as (
   delete from public.push_queue where record in (
     select record from public.push_queue where due<=now() order by due limit 50 for update skip locked
   ) returning record,due
 )
 select distinct dev.body->>'text'
 from claimed q join public.records r on r.id=q.record
 join public.couple_members m on m.couple=r.space and m.person<>r.owner
 join public.records dev on dev.kind='device' and dev.owner=m.person
 left join public.records prefs on prefs.kind='settings' and prefs.owner=m.person
 where q.due>now()-interval '1 hour' and coalesce(prefs.body->>'quiet','false')<>'true'
 and not coalesce(prefs.body->'muted' ? (case when r.kind='event' then 'Planes' when r.kind='letter' then 'Cartas'
 when r.body->>'category' in ('Hidratación','Gestos') then r.body->>'category' else 'Chat' end),false)
 and not exists(select from public.records t where t.space=r.space and t.kind='moment' and (t.body->>'end')::timestamptz>now())
$$;
revoke all on function public.take_notices() from public,anon,authenticated;
grant execute on function public.take_notices() to service_role;
