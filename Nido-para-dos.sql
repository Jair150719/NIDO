-- Nido personal. Solo para un proyecto nuevo y exclusivo de Supabase.
-- Primero desactiva las altas públicas y crea exactamente dos usuarios en Auth.
-- Bloquea el alta de otras identidades. No contiene usuarios, claves ni datos de ejemplo.
-- Las cuentas de la V3 permanecen en los teléfonos.
begin;
do $preparar$
begin
  if to_regclass('public.profiles') is not null or to_regclass('public.records') is not null
     or exists(select 1 from storage.buckets)
     or exists(select 1 from pg_tables where schemaname='public') then
    raise exception 'Usa un proyecto nuevo y exclusivo. Se encontraron tablas o almacenamiento existentes.';
  end if;
  if (select count(*) from auth.users) <> 2 then
    raise exception 'Configura únicamente las dos cuentas de Nido en Authentication antes de ejecutar este archivo.';
  end if;
end
$preparar$;

-- 202612160001_core.sql
-- All writes use nido_action. No service credential is needed on a phone.
create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 name text not null check(length(name) between 1 and 80),
 created_at timestamptz not null default now()
);
create function public.init_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,name) values(new.id,coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'),80),''),'Mi perfil'));
 return new;
end $$;
create trigger init_profile after insert on auth.users for each row execute function public.init_profile();
insert into public.profiles(id,name) select id,'Mi perfil' from auth.users on conflict do nothing;
create table public.couples (
 id uuid primary key default gen_random_uuid(), title text not null default 'Nuestro nido' check(length(title) between 1 and 100),
 start date not null default current_date, created_at timestamptz not null default now(), closed_at timestamptz
);
create table public.couple_members (
 person uuid primary key references public.profiles on delete cascade,
 couple uuid not null references public.couples on delete cascade,
 slot smallint not null check(slot in(1,2)), unique(couple,slot)
);
create table public.couple_invitations (
 hash bytea primary key, creator uuid not null references public.profiles on delete cascade,
 expires timestamptz not null default now()+interval '24 hours',created_at timestamptz not null default now()
);
create index on public.couple_invitations(creator);
create table public.financial_agreements (
 id uuid primary key default gen_random_uuid(), couple uuid not null references public.couples,
 creator uuid not null references public.profiles on delete cascade, body jsonb not null,
 status text not null default 'pending' check(status in ('pending','active','closed')),
 accepted_by uuid references public.profiles on delete cascade, created_at timestamptz not null default now(),
 check(creator<>accepted_by), check(status<>'active' or accepted_by is not null)
);
create unique index one_agreement on public.financial_agreements(couple) where status<>'closed';
create table public.records(
 id uuid primary key,owner uuid not null references public.profiles on delete cascade,
 space uuid not null, kind text not null, body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<=60000),
 version int not null default 1, unlock timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(unlock is null or kind='letter'),
 check(kind<>'letter' or not (body ?| array['photos','audio'])),
 check(kind not in ('entry','goal','limit','settlement') or
   (body ?& array['amount','date','currency'] and (body->>'amount') ~ '^[1-9][0-9]{0,11}$'
    and body->>'currency' in ('PEN','USD','EUR') and (body->>'date')::date is not null))
);
create index on public.records(space,kind,created_at desc);
create index on public.records(owner);
create unique index private_settings on public.records(owner) where kind='settings';
create unique index one_projection on public.records(space,(body->>'source')) where kind='entry' and body?'source';
create unique index one_limit on public.records(space,left(body->>'date',7),(body->>'category')) where kind='limit';
create table public.financial_change_log (
 operation uuid not null,space uuid not null,version int not null, body jsonb not null,
 actor uuid references public.profiles on delete cascade, created_at timestamptz not null default now(),
 primary key(operation,version)
);
create function public.member_of(s uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.couple_members where person=auth.uid() and couple=s)
$$;
create function public.allows(s uuid,author uuid,k text,opens timestamptz) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
  (s=auth.uid() and author=auth.uid() and k in ('cycle','settings','star','entry','limit','goal','device','account'))
  or (public.member_of(s) and k in ('memory','event','reaction','comment','reply','message','letter','dream','moment','update','request')
     and (author=auth.uid() or opens is null or opens<=now()))
  or (k in ('entry','limit','goal','settlement') and exists(select from public.financial_agreements f
   where f.id=s and f.status='active' and public.member_of(f.couple) and (f.body->>'date')::date<=current_date))
 )
$$;
do $$ declare t text; begin
 foreach t in array array['profiles','couples','couple_members','couple_invitations','financial_agreements','records','financial_change_log'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;
grant select on public.records,public.financial_change_log to authenticated;
create policy readable on public.records for select to authenticated using(public.allows(space,owner,kind,unlock));
create policy history on public.financial_change_log for select to authenticated using(public.allows(space,actor,'entry',null));
create function public.snapshot() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid=auth.uid(); c uuid; result jsonb;
begin
 if u is null then raise exception 'Inicia sesión.'; end if;
 select couple into c from public.couple_members where person=u;
 select jsonb_build_object(
 'me',(select jsonb_build_object('id',id,'name',name) from public.profiles where id=u),
 'pair',(select jsonb_build_object('id',id,'title',title,'start',start,'members',
 (select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by m.slot) from public.profiles p join public.couple_members m on p.id=m.person where m.couple=c))
 from public.couples where id=c),
 'agreement',(select to_jsonb(a) from public.financial_agreements a where couple=c and status<>'closed' and (status='active' or created_at>now()-interval '7 days')),
 'items',coalesce((select jsonb_agg(to_jsonb(r) order by created_at desc) from public.records r
 where (r.space=u or r.space=c or r.space in(select id from public.financial_agreements where couple=c and status='active'))
 and public.allows(r.space,r.owner,r.kind,r.unlock)),'[]')) into result;
 return result;
end $$;
create function public.nido_action(action text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid=auth.uid(); c uuid; f public.financial_agreements; inviter uuid; code text;
 r public.records; oldrow public.records; source public.records;
 key uuid=(payload->>'id')::uuid; s uuid; k text; b jsonb; ts timestamptz; v int;
begin
 if u is null then raise exception 'Inicia sesión.'; end if;
 -- Lock both people in stable order before consuming any invitation.
 if action='join' then
  select creator into inviter from public.couple_invitations where hash=sha256(convert_to(payload->>'code','UTF8')) and expires>now();
 end if;
 perform 1 from public.profiles where id in(u,inviter) order by id for update;
 select couple into c from public.couple_members where person=u;
 if c is not null then
  perform 1 from public.couples where id=c and closed_at is null for update;
  if not found then raise exception 'Vinculación cerrada.'; end if;
  update public.financial_agreements set status='closed' where couple=c and status='pending' and created_at<=now()-interval '7 days';
  select * into f from public.financial_agreements where couple=c and status<>'closed' for update;
 end if;
 if action='profile' then
  update public.profiles set name=trim(payload->>'name') where id=u;
 elsif action='invite' and c is null then
  if (select count(*) from public.couple_invitations where creator=u and created_at>now()-interval '1 hour')>=10 then raise exception 'Inténtalo más tarde.';end if;
  code=replace(gen_random_uuid()::text,'-','');
  insert into public.couple_invitations(hash,creator) values(sha256(convert_to(code,'UTF8')),u);
  return to_jsonb(code);
 elsif action='join' and c is null and inviter<>u then
  delete from public.couple_invitations where creator=inviter and hash=sha256(convert_to(payload->>'code','UTF8')) and expires>now();
  if not found or exists(select from public.couple_members where person=inviter) then raise exception 'Código no válido o vencido.'; end if;
  insert into public.couples default values returning id into c;
  insert into public.couple_members(person,couple,slot) values(inviter,c,1),(u,c,2);
  delete from public.couple_invitations where creator in(inviter,u);
 elsif action='pair' and c is not null and (payload->>'start')::date<=current_date+1 then
  update public.couples set start=(payload->>'start')::date,title=trim(payload->>'title') where id=c;
 elsif action='leave' and c is not null then
  update public.couples set closed_at=now() where id=c;
  update public.financial_agreements set status='closed' where couple=c;
  delete from public.couple_members where couple=c;
 elsif action='propose' and c is not null and f.id is null and payload->>'mode' in ('Mixta','Conjunta')
  and payload->>'currency' in ('PEN','EUR','USD') and (payload->>'date')::date is not null
  and (payload->>'amount') ~ '^[0-9]{1,12}$' then
  insert into public.financial_agreements(creator,couple,body) values(u,c,payload);
 elsif action='accept' and f.status='pending' and f.id=key and f.creator<>u then
  update public.financial_agreements set status='active',accepted_by=u where id=key;
 elsif action='close' and f.id=key then
  update public.financial_agreements set status='closed' where id=key;
 elsif action='end_moment' and c is not null then
  delete from public.records where space=c and kind='moment' and id=key;
 elsif action='confirm_settlement' and f.status='active' then
  update public.records set body=body||'{"confirmed":true}',version=version+1,updated_at=now()
   where id=key and space=f.id and owner<>u and kind='settlement' and body->>'confirmed'='false' returning * into r;
  if not found then raise exception 'No se puede confirmar.';end if;
 elsif action='remove' then
  delete from public.records where id=key and owner=u and version=(payload->>'version')::int
  and public.allows(space,owner,kind,unlock) and kind not in ('entry','settlement') returning * into oldrow;
  if not found then raise exception 'El registro cambió o ya no tienes acceso.';end if;
  if oldrow.kind in ('memory','event','message','dream') then
   delete from public.records where space=oldrow.space and kind in ('comment','reply','reaction') and body->>'parent'=key::text;
  end if;
 elsif action='save' then
  s=(payload->>'space')::uuid; k=payload->>'kind'; b=payload->'body'; ts=(payload->>'unlock')::timestamptz;v=(payload->>'version')::int;
  if public.allows(s,u,k,ts) is not true then raise exception 'Sin acceso a este espacio.';end if;
  select * into oldrow from public.records where id=key and owner=u and kind=k and space=s for update;
  if oldrow.version=v+1 and oldrow.body=b and oldrow.unlock is not distinct from ts then return 'true';end if;
  if v is null or v<>coalesce(oldrow.version,0) then raise exception 'El registro cambió. Vuelve a abrirlo.';end if;
  if k in ('memory','event','cycle') and (b->>'date')::date is null then raise exception 'Fecha inválida.';end if;
  if k='moment' and not ((b->>'end')::timestamptz between now() and now()+interval '121 minutes') then raise exception 'Duración inválida.';end if;
  if k='entry' and (coalesce(b->>'kind','') not in ('income','expense','initial','refund','reserve','release','credit','paycard','deposit')
    or coalesce(b->>'status','') not in ('Pendiente','Confirmado','Anulado')) then raise exception 'Movimiento inválido.';end if;
  if s=f.id then
   if b->>'currency' is distinct from f.body->>'currency' or b?'account' or (b->>'kind'='income' and f.body->>'mode'<>'Conjunta') then raise exception 'Revisa el acuerdo.';end if;
   if k='settlement' and (v<>0 or b->>'confirmed' is distinct from 'false' or b->>'kind' is distinct from 'settle' or coalesce(b->>'paid','') not in ('0','1')) then raise exception 'Reembolso inválido.';end if;
   if k='entry' and (oldrow.body ?| array['source','paid'] or b?'paid' and (v<>0 or b->>'kind'<>'expense' or not (b?'share')
    or (b->>'paid')::bigint not in (0,(b->>'amount')::bigint) or (b->>'share')::bigint not between 0 and (b->>'amount')::bigint)) then raise exception 'Reparto inválido o bloqueado.';end if;
   if b?'source' then
    select * into source from public.records where owner=u and space=u and id=(b->>'source')::uuid and kind='entry' and body->>'kind'='expense' and body->>'status'='Confirmado';
    if not found or k<>'entry' or b->>'kind' is distinct from 'expense' or b->>'status' is distinct from 'Confirmado'
      or b-array['kind','category','amount','date','source','currency','status','paid','share','rule']<>'{}'
      or source.body->>'currency' is distinct from b->>'currency' or source.body->'amount' is distinct from b->'amount'
      or source.body->>'category' is distinct from b->>'category' or source.body->>'date' is distinct from b->>'date'
      then raise exception 'La proyección no coincide.'; end if;
   elsif (b->>'date')::date<(f.body->>'date')::date then raise exception 'Anterior al acuerdo.';end if;
  end if;
  if v=0 then
   insert into public.records(id,owner,space,kind,body,unlock) values(key,u,s,k,b,ts) returning * into r;
  else
   update public.records set body=b,version=v+1,unlock=ts,updated_at=now() where id=key and owner=u and space=s and kind=k and version=v returning * into r;
   if not found then raise exception 'Conflicto de edición.';end if;
  end if;
 else raise exception 'Acción no disponible o código vencido.';
 end if;
 if r.kind in ('entry','settlement','limit','goal') then
  insert into public.financial_change_log(operation,space,version,body,actor) values(r.id,r.space,r.version,r.body,u);
 end if;
 return 'true';
exception when unique_violation then raise exception 'El registro ya existe.';
end $$;
revoke all on function public.nido_action(text,jsonb),public.snapshot(),public.init_profile(),public.allows(uuid,uuid,text,timestamptz),public.member_of(uuid) from public,anon;
grant execute on function public.nido_action(text,jsonb),public.snapshot(),public.allows(uuid,uuid,text,timestamptz),public.member_of(uuid) to authenticated;

-- 202612160002_media.sql
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('private','private',false,10485760,array['image/jpeg','audio/mp4','audio/webm'])
 on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy nido_upload on storage.objects for insert to authenticated with check (
 bucket_id='private' and (split_part(name,'/',1)=auth.uid()::text or public.member_of(split_part(name,'/',1)::uuid))
);
-- A file must actually be linked to a visible record, including for its uploader.
create policy nido_read on storage.objects for select to authenticated using(
 bucket_id='private' and exists(select from public.records r where r.space::text=split_part(name,'/',1)
 and (r.body->'photos' ? name or r.body->>'audio'=name))
);
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime') and not exists(
 select from pg_publication_tables where pubname='supabase_realtime' and tablename='records' and schemaname='public')
 then alter publication supabase_realtime add table public.records;end if;
end $$;

-- 202612160003_notifications.sql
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

-- 202612160004_transfers.sql
-- The second leg is private. Neither its account nor its id enters the shared record.
create function public.record_transfer() returns trigger language plpgsql security definer set search_path='' as $$
declare dest public.records; cur text;
begin
 if new.kind<>'entry' then return new; end if;
 if tg_op='UPDATE' and (old.body->>'kind' in ('withdraw','deposit') or new.body->>'kind'='deposit') then
  raise exception 'Una transferencia registrada no se edita.';
 end if;
 if new.body->>'kind'='deposit' then
  if new.space=new.owner or new.body->>'status'<>'Confirmado' then raise exception 'Aporte inválido.'; end if;
  select body->>'currency' into cur from public.records where owner=new.owner and kind='settings';
  if coalesce(cur,'PEN')<>new.body->>'currency' then raise exception 'Se requieren cuentas en la misma moneda.'; end if;
  insert into public.records(id,owner,space,kind,body)
   values(gen_random_uuid(),new.owner,new.owner,'entry',jsonb_build_object(
    'source',new.id,'amount',new.body->'amount','kind','withdraw','category','Transferencia al fondo',
    'currency',new.body->>'currency','date',new.body->>'date','status','Confirmado'))
   returning * into dest;
  insert into public.financial_change_log(operation,space,version,body,actor)
   values(dest.id,dest.space,dest.version,dest.body,dest.owner);
 end if;
 return new;
end $$;
revoke all on function public.record_transfer() from public,anon,authenticated;
create trigger fund_transfer after insert or update on public.records for each row execute function public.record_transfer();

-- 202612160005_closing.sql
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

-- 202612160006_forecasts.sql
create unique index financial_occurrence on public.records(owner,(body->>'series'),(body->>'occurrence'))
 where kind='entry' and body?'series';
create function public.forecast_series() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer; d date; next_day date; child public.records;
begin
 if new.kind<>'entry' or new.space<>new.owner or new.body->>'kind' not in ('income','expense')
  or not new.body?'repeat' or new.body?'series' then return new;end if;
 n=(new.body->>'occurrences')::int;
 if n is null or n not between 2 and 24 or new.body->>'repeat' not in ('Semanal','Cada 14 días','Mensual')
  then raise exception 'Revisa la repetición.'; end if;
 d=(new.body->>'date')::date;
 for i in 1..n-1 loop
  next_day=case new.body->>'repeat' when 'Mensual' then (d+make_interval(months=>i))::date
   when 'Semanal' then d+7*i else d+14*i end;
  insert into public.records(id,space,owner,kind,body) values(gen_random_uuid(),new.owner,new.owner,'entry',
   (new.body-array['repeat','occurrences'])||jsonb_build_object('date',next_day,'series',new.id,'occurrence',i,'status','Pendiente'))
   returning * into child;
  insert into public.financial_change_log(operation,space,version,body,actor)
   values(child.id,child.space,child.version,child.body,child.owner);
 end loop;
 return new;
end $$;
revoke all on function public.forecast_series() from public,anon,authenticated;
create trigger scheduled_entries after insert on public.records for each row execute function public.forecast_series();

-- 202612160007_deletion.sql
create function public.owned_paths(subject uuid) returns table(path text)
 language sql stable security definer set search_path='' as $$
 select name from storage.objects where owner_id=subject::text and bucket_id='private' limit 100
$$;
revoke all on function public.owned_paths(uuid) from public,anon,authenticated;
grant execute on function public.owned_paths(uuid) to service_role;
grant select on public.couple_members to service_role;
create function public.require_unlinked() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.couple_members where person=old.id) then raise exception 'Cierra tu espacio de pareja antes de eliminar la cuenta.';end if;
 return old;
end $$;
revoke all on function public.require_unlinked() from public,anon,authenticated;
create trigger require_unlinked before delete on public.profiles for each row execute function public.require_unlinked();

-- 202612160008_separate_income.sql
-- Keep existing records. Reclassify only an explicitly selected transfer owned by the caller.
-- The second leg is private. Neither its account nor its id enters the shared record.
create or replace function public.record_transfer() returns trigger language plpgsql security definer set search_path='' as $$
declare dest public.records; cur text;
begin
 if new.kind<>'entry' then return new; end if;
 -- Only the two exact transitions used in reclassify are permitted.
 if tg_op='UPDATE' and old.owner=auth.uid() and new.owner=old.owner and new.space=old.space then
  if old.body->>'kind'='deposit' and new.body=(old.body||'{"kind":"income"}'::jsonb) then return new; end if;
  if old.body->>'kind'='withdraw' and new.body=(old.body||'{"status":"Anulado"}'::jsonb)
    and exists(select from public.records where owner=new.owner and id=(old.body->>'source')::uuid and body->>'kind'='income' and space<>new.owner)
    then return new; end if;
 end if;
 if tg_op='UPDATE' and (old.body->>'kind' in ('withdraw','deposit') or new.body->>'kind'='deposit') then
  raise exception 'Una transferencia registrada no se edita.';
 end if;
 if new.body->>'kind'='deposit' then
  if new.space=new.owner or new.body->>'status'<>'Confirmado' then raise exception 'Aporte inválido.'; end if;
  select body->>'currency' into cur from public.records where owner=new.owner and kind='settings';
  if coalesce(cur,'PEN')<>new.body->>'currency' then raise exception 'Se requieren cuentas en la misma moneda.'; end if;
  insert into public.records(id,owner,space,kind,body)
   values(gen_random_uuid(),new.owner,new.owner,'entry',jsonb_build_object(
    'source',new.id,'amount',new.body->'amount','kind','withdraw','category','Transferencia al fondo',
    'currency',new.body->>'currency','date',new.body->>'date','status','Confirmado'))
   returning * into dest;
  insert into public.financial_change_log(operation,space,version,body,actor)
   values(dest.id,dest.space,dest.version,dest.body,dest.owner);
 end if;
 return new;
end $$;
revoke all on function public.record_transfer() from public,anon,authenticated;

create or replace function public.nido_action(action text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid=auth.uid(); c uuid; f public.financial_agreements; inviter uuid; code text;
 r public.records; oldrow public.records; source public.records;
 key uuid=(payload->>'id')::uuid; s uuid; k text; b jsonb; ts timestamptz; v int;
begin
 if u is null then raise exception 'Inicia sesión.'; end if;
 -- Lock both people in stable order before consuming any invitation.
 if action='join' then
  select creator into inviter from public.couple_invitations where hash=sha256(convert_to(payload->>'code','UTF8')) and expires>now();
 end if;
 perform 1 from public.profiles where id in(u,inviter) order by id for update;
 select couple into c from public.couple_members where person=u;
 if c is not null then
  perform 1 from public.couples where id=c and closed_at is null for update;
  if not found then raise exception 'Vinculación cerrada.'; end if;
  update public.financial_agreements set status='closed' where couple=c and status='pending' and created_at<=now()-interval '7 days';
  select * into f from public.financial_agreements where couple=c and status<>'closed' for update;
 end if;
 if action='profile' then
  update public.profiles set name=trim(payload->>'name') where id=u;
 elsif action='invite' and c is null then
  if (select count(*) from public.couple_invitations where creator=u and created_at>now()-interval '1 hour')>=10 then raise exception 'Inténtalo más tarde.';end if;
  code=replace(gen_random_uuid()::text,'-','');
  insert into public.couple_invitations(hash,creator) values(sha256(convert_to(code,'UTF8')),u);
  return to_jsonb(code);
 elsif action='join' and c is null and inviter<>u then
  delete from public.couple_invitations where creator=inviter and hash=sha256(convert_to(payload->>'code','UTF8')) and expires>now();
  if not found or exists(select from public.couple_members where person=inviter) then raise exception 'Código no válido o vencido.'; end if;
  insert into public.couples default values returning id into c;
  insert into public.couple_members(person,couple,slot) values(inviter,c,1),(u,c,2);
  delete from public.couple_invitations where creator in(inviter,u);
 elsif action='pair' and c is not null and (payload->>'start')::date<=current_date+1 then
  update public.couples set start=(payload->>'start')::date,title=trim(payload->>'title') where id=c;
 elsif action='leave' and c is not null then
  update public.couples set closed_at=now() where id=c;
  update public.financial_agreements set status='closed' where couple=c;
  delete from public.couple_members where couple=c;
 elsif action='propose' and c is not null and f.id is null and payload->>'mode' in ('Mixta','Conjunta')
  and payload->>'currency' in ('PEN','EUR','USD') and (payload->>'date')::date is not null
  and (payload->>'amount') ~ '^[0-9]{1,12}$' then
  insert into public.financial_agreements(creator,couple,body) values(u,c,payload);
 elsif action='accept' and f.status='pending' and f.id=key and f.creator<>u then
  update public.financial_agreements set status='active',accepted_by=u where id=key;
 elsif action='close' and f.id=key then
  update public.financial_agreements set status='closed' where id=key;
 elsif action='end_moment' and c is not null then
  delete from public.records where space=c and kind='moment' and id=key;
 elsif action='confirm_settlement' and f.status='active' then
  update public.records set body=body||'{"confirmed":true}',version=version+1,updated_at=now()
   where id=key and space=f.id and owner<>u and kind='settlement' and body->>'confirmed'='false' returning * into r;
  if not found then raise exception 'No se puede confirmar.';end if;
 elsif action='remove' then
  delete from public.records where id=key and owner=u and version=(payload->>'version')::int
  and public.allows(space,owner,kind,unlock) and kind not in ('entry','settlement') returning * into oldrow;
  if not found then raise exception 'El registro cambió o ya no tienes acceso.';end if;
  if oldrow.kind in ('memory','event','message','dream') then
   delete from public.records where space=oldrow.space and kind in ('comment','reply','reaction') and body->>'parent'=key::text;
  end if;
 elsif action='reclassify' then
  if f.status is distinct from 'active' or not public.allows(f.id,u,'entry',null) then raise exception 'Sin acceso.';end if;
  select * into oldrow from public.records where id=key and space=f.id and owner=u and kind='entry'
    and body->>'kind'='deposit' and body->>'status'='Confirmado' and version=(payload->>'version')::int for update;
  if not found then raise exception 'Revisa el aporte.';end if;
  select * into source from public.records where owner=u and space=u and kind='entry'
    and body->>'kind'='withdraw' and body->>'source'=key::text and body->>'status'='Confirmado'
    and body->'amount'=oldrow.body->'amount' and body->'currency'=oldrow.body->'currency' for update;
  if not found then raise exception 'El descuento ya se corrigió o no corresponde.';end if;
  update public.records set body=body||'{"kind":"income"}',version=version+1,updated_at=now() where id=key returning * into r;
  update public.records set body=body||'{"status":"Anulado"}',version=version+1,updated_at=now() where id=source.id returning * into source;
  insert into public.financial_change_log(operation,space,version,body,actor) values(source.id,u,source.version,source.body,u);
 elsif action in ('save','transfer') then
  s=(payload->>'space')::uuid; k=payload->>'kind'; b=payload->'body'; ts=(payload->>'unlock')::timestamptz;v=(payload->>'version')::int;
  if action='transfer' and (k is distinct from 'entry' or b->>'kind' is distinct from 'deposit'
     or f.status is distinct from 'active' or s is distinct from f.id or v is distinct from 0) then raise exception 'Transferencia inválida.';end if;
  if action='save' and k='entry' and b->>'kind'='deposit' then raise exception 'Usa la opción de transferencia.';end if;
  if public.allows(s,u,k,ts) is not true then raise exception 'Sin acceso a este espacio.';end if;
  select * into oldrow from public.records where id=key and owner=u and kind=k and space=s for update;
  if oldrow.version=v+1 and oldrow.body=b and oldrow.unlock is not distinct from ts then return 'true';end if;
  if v is null or v<>coalesce(oldrow.version,0) then raise exception 'El registro cambió. Vuelve a abrirlo.';end if;
  if k in ('memory','event','cycle') and (b->>'date')::date is null then raise exception 'Fecha inválida.';end if;
  if k='moment' and not ((b->>'end')::timestamptz between now() and now()+interval '121 minutes') then raise exception 'Duración inválida.';end if;
  if k='entry' and (coalesce(b->>'kind','') not in ('income','expense','initial','refund','reserve','release','credit','paycard','deposit')
    or coalesce(b->>'status','') not in ('Pendiente','Confirmado','Anulado')) then raise exception 'Movimiento inválido.';end if;
  if s=f.id then
   if b->>'currency' is distinct from f.body->>'currency' or b?'account' then raise exception 'Revisa el acuerdo.';end if;
   if k='settlement' and (v<>0 or b->>'confirmed' is distinct from 'false' or b->>'kind' is distinct from 'settle' or coalesce(b->>'paid','') not in ('0','1')) then raise exception 'Reembolso inválido.';end if;
   if k='entry' and (oldrow.body ?| array['source','paid'] or b?'paid' and (v<>0 or b->>'kind'<>'expense' or not (b?'share')
    or (b->>'paid')::bigint not in (0,(b->>'amount')::bigint) or (b->>'share')::bigint not between 0 and (b->>'amount')::bigint)) then raise exception 'Reparto inválido o bloqueado.';end if;
   if b?'source' then
    select * into source from public.records where owner=u and space=u and id=(b->>'source')::uuid and kind='entry' and body->>'kind'='expense' and body->>'status'='Confirmado';
    if not found or k<>'entry' or b->>'kind' is distinct from 'expense' or b->>'status' is distinct from 'Confirmado'
      or b-array['kind','category','amount','date','source','currency','status','paid','share','rule']<>'{}'
      or source.body->>'currency' is distinct from b->>'currency' or source.body->'amount' is distinct from b->'amount'
      or source.body->>'category' is distinct from b->>'category' or source.body->>'date' is distinct from b->>'date'
      then raise exception 'La proyección no coincide.'; end if;
   elsif (b->>'date')::date<(f.body->>'date')::date then raise exception 'Anterior al acuerdo.';end if;
  end if;
  if v=0 then
   insert into public.records(id,owner,space,kind,body,unlock) values(key,u,s,k,b,ts) returning * into r;
  else
   update public.records set body=b,version=v+1,unlock=ts,updated_at=now() where id=key and owner=u and space=s and kind=k and version=v returning * into r;
   if not found then raise exception 'Conflicto de edición.';end if;
  end if;
 else raise exception 'Acción no disponible o código vencido.';
 end if;
 if r.kind in ('entry','settlement','limit','goal') then
  insert into public.financial_change_log(operation,space,version,body,actor) values(r.id,r.space,r.version,r.body,u);
 end if;
 return 'true';
exception when unique_violation then raise exception 'El registro ya existe.';
end $$;

-- 202612160009_device_expense.sql
-- A confirmed, deliberately published projection of a phone-only expense.
-- Its original note, account, and balance must never enter the shared ledger.
create or replace function public.nido_share_expense(payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  u uuid=auth.uid(); k uuid=(payload->>'id')::uuid; s uuid=(payload->>'space')::uuid;
  f public.financial_agreements; b jsonb=payload->'body'; r public.records;
  origin uuid=(b->>'source')::uuid; slot_no int; total bigint;
begin
  if u is null or (payload->>'owner')::uuid is distinct from u
     or payload->>'kind' is distinct from 'entry' or payload->>'version' is distinct from '0'
     or k is null or origin is null or k=origin then
    raise exception 'Revisa el gasto seleccionado.';
  end if;
  select * into f from public.financial_agreements where id=s and status='active'
    and public.member_of(couple) for update;
  if not found or public.allows(s,u,'entry',null) is not true then raise exception 'Sin acuerdo activo.'; end if;
  select slot into slot_no from public.couple_members where person=u and couple=f.couple;
  if slot_no is null or b->>'kind' is distinct from 'expense' or b->>'status' is distinct from 'Confirmado'
     or b->>'rule' is distinct from 'Partes iguales' or b->>'currency' is distinct from f.body->>'currency'
     or coalesce(b->>'amount','') !~ '^[1-9][0-9]{0,11}$' or jsonb_typeof(b->'amount')<>'number'
     or coalesce(b->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (b->>'date')::date is null
     or length(coalesce(b->>'category','')) not between 1 and 100
     or jsonb_typeof(b->'category')<>'string'
     or b-array['kind','category','amount','date','source','currency','status','paid','share','rule']<>'{}'
     then raise exception 'Revisa los datos que quieres compartir.'; end if;
  total=(b->>'amount')::bigint;
  if b->'paid' is distinct from to_jsonb(case when slot_no=1 then total else 0 end)
     or b->'share' is distinct from to_jsonb((total+1)/2) then raise exception 'Revisa el reparto.';end if;
  insert into public.records(id,owner,space,kind,body) values(k,u,s,'entry',b) returning * into r;
  insert into public.financial_change_log(operation,space,version,body,actor) values(r.id,s,r.version,b,u);
  return 'true';
exception when unique_violation then raise exception 'Este gasto ya se compartió.';
end $$;
revoke all on function public.nido_share_expense(jsonb) from public,anon;
grant execute on function public.nido_share_expense(jsonb) to authenticated;


-- Exclusivo de esta edición personal. La restricción se conserva aunque se borre una cuenta.
do $privado$
declare miembros uuid[];
begin
  select array_agg(id order by id) into miembros from public.profiles;
  if cardinality(miembros) is distinct from 2 then
    raise exception 'Cambió la lista de usuarios. Revisa las cuentas antes de continuar.';
  end if;
  execute format('alter table public.profiles add constraint nido_solo_dos check (id in (%L::uuid,%L::uuid))',
                 miembros[1],miembros[2]);
end
$privado$;
commit;
select 'Nido preparado para dos cuentas. Falta conectar la app y aceptar la invitación.' as resultado;
