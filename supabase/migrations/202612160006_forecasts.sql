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
