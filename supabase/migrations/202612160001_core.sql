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
