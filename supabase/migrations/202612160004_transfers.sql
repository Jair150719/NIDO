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
