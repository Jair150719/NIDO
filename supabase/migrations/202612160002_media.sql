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
