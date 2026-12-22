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
