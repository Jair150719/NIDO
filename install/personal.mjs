// Optional, one-time setup for an isolated two-person Supabase project.
// The standard multi-couple migrations remain byte-for-byte unchanged.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function personalSql() {
  const dir = new URL('../supabase/migrations/', import.meta.url)
  const migrations = readdirSync(dir)
    .filter((name) => /^\d+_\w+\.sql$/.test(name))
    .sort()
  if (!migrations.length) throw Error('Faltan las migraciones de Nido.')
  return `-- Nido personal. Solo para un proyecto nuevo y exclusivo de Supabase.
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

${migrations.map((name) => '-- ' + name + '\n' + readFileSync(new URL(name, dir), 'utf8')).join('\n')}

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
`
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  writeFileSync(new URL('../Nido-para-dos.sql', import.meta.url), personalSql())
}
