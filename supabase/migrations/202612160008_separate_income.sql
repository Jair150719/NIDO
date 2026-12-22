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
