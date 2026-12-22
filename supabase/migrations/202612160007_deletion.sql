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
