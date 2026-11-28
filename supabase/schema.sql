-- CRDP Horas: esquema para Supabase.
-- Ejecutar completo en Supabase > SQL Editor.
-- Cada tabla guarda el registro en "data" (jsonb), igual que la app.

create extension if not exists pgcrypto;

-- Socios autorizados: solo quien esté aquí ve costos, precios y utilidad.
create table if not exists public.socios_autorizados (
  user_id uuid primary key references auth.users(id),
  nombre text
);
alter table public.socios_autorizados enable row level security;
create policy "socios se ven a sí mismos" on public.socios_autorizados for select using (user_id = auth.uid());

create or replace function public.es_socio() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.socios_autorizados where user_id = auth.uid());
$$;

-- Tablas de la app
do $$
declare t text;
begin
  foreach t in array array['usuarios','clientes','proyectos','finanzas','horas','gastos','mensajes','bitacora','ajustes'] loop
    execute format('create table if not exists public.%I (
      id text primary key,
      data jsonb not null,
      owner uuid default auth.uid(),
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Sin políticas de DELETE en ninguna tabla: nada se puede eliminar desde la app.

-- usuarios
create policy "usuarios lectura" on public.usuarios for select to authenticated using (true);
create policy "usuarios alta propia" on public.usuarios for insert to authenticated with check (id = auth.uid()::text);
create policy "usuarios edición propia" on public.usuarios for update to authenticated using (id = auth.uid()::text or public.es_socio());

-- clientes y proyectos: todos leen, solo socios escriben
create policy "clientes lectura" on public.clientes for select to authenticated using (true);
create policy "clientes alta socios" on public.clientes for insert to authenticated with check (public.es_socio());
create policy "clientes edición socios" on public.clientes for update to authenticated using (public.es_socio());
create policy "proyectos lectura" on public.proyectos for select to authenticated using (true);
create policy "proyectos alta socios" on public.proyectos for insert to authenticated with check (public.es_socio());
create policy "proyectos edición socios" on public.proyectos for update to authenticated using (public.es_socio());

-- finanzas (precio y presupuesto de costo): solo socios
create policy "finanzas socios" on public.finanzas for all to authenticated using (public.es_socio()) with check (public.es_socio());

-- ajustes: jornada y hora de alerta visibles para todos; tarifas solo socios
create policy "ajustes lectura" on public.ajustes for select to authenticated using (public.es_socio() or id in ('jornada','horaAlerta'));
create policy "ajustes alta socios" on public.ajustes for insert to authenticated with check (public.es_socio());
create policy "ajustes edición socios" on public.ajustes for update to authenticated using (public.es_socio());

-- horas: cada quien las suyas; socios leen todas
create policy "horas lectura" on public.horas for select to authenticated using (owner = auth.uid() or public.es_socio());
create policy "horas alta propia" on public.horas for insert to authenticated with check (owner = auth.uid() and data->>'usuarioId' = auth.uid()::text);
create policy "horas edición propia" on public.horas for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

-- gastos: cada quien envía los suyos; socios leen todos y cambian el estado
create policy "gastos lectura" on public.gastos for select to authenticated using (owner = auth.uid() or public.es_socio());
create policy "gastos alta propia" on public.gastos for insert to authenticated with check (owner = auth.uid() and data->>'usuarioId' = auth.uid()::text);
create policy "gastos estado socios" on public.gastos for update to authenticated using (public.es_socio());

-- mensajes: los inserta la función enviar-mensaje; cada quien ve solo los suyos no anónimos
create policy "mensajes propios" on public.mensajes for select to authenticated using (owner = auth.uid() and coalesce((data->>'anonimo')::boolean, false) = false);

-- bitácora: todos escriben, solo socios leen
create policy "bitacora alta" on public.bitacora for insert to authenticated with check (owner = auth.uid());
create policy "bitacora lectura socios" on public.bitacora for select to authenticated using (public.es_socio());

-- Reglas que no dependen de la app (se aplican aunque alguien manipule el navegador)
create or replace function public.validar_horas() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  f date := (new.data->>'fecha')::date;
  est text;
begin
  new.updated_at := now();
  if date_trunc('week', f) <> date_trunc('week', hoy) then
    raise exception 'La semana ya está cerrada; solicita una corrección.';
  end if;
  if f > hoy then raise exception 'No se pueden registrar horas en días futuros.'; end if;
  if tg_op = 'UPDATE' then
    if date_trunc('week', (old.data->>'fecha')::date) <> date_trunc('week', hoy) then
      raise exception 'La semana ya está cerrada; solicita una corrección.';
    end if;
    if old.data->>'proyectoId' <> new.data->>'proyectoId' or old.data->>'fecha' <> new.data->>'fecha' or old.data->>'usuarioId' <> new.data->>'usuarioId' then
      raise exception 'No se puede cambiar el proyecto, la fecha ni el usuario de un registro.';
    end if;
    new.created_at := old.created_at;
  end if;
  select data->>'estado' into est from public.proyectos where id = new.data->>'proyectoId';
  if est is distinct from 'activo' then raise exception 'El proyecto está cerrado o no existe.'; end if;
  if (new.data->>'horas')::numeric < 0 or (new.data->>'horas')::numeric > 24 then raise exception 'Horas fuera de rango.'; end if;
  return new;
end $$;
drop trigger if exists trg_validar_horas on public.horas;
create trigger trg_validar_horas before insert or update on public.horas for each row execute function public.validar_horas();

create or replace function public.proteger_proyecto_cerrado() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.data->>'estado' = 'cerrado' then raise exception 'El proyecto está cerrado y no se puede modificar.'; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists trg_proyecto_cerrado on public.proyectos;
create trigger trg_proyecto_cerrado before update on public.proyectos for each row execute function public.proteger_proyecto_cerrado();

-- Funciones: el trigger no se puede llamar por API; es_socio solo con sesión iniciada.
revoke execute on function public.validar_horas() from public, anon, authenticated;
revoke execute on function public.es_socio() from public, anon;
grant execute on function public.es_socio() to authenticated;

-- Almacenamiento de facturas (privado)
insert into storage.buckets (id, name, public) values ('facturas', 'facturas', false) on conflict (id) do nothing;
create policy "facturas subir propias" on storage.objects for insert to authenticated
  with check (bucket_id = 'facturas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "facturas ver propias o socios" on storage.objects for select to authenticated
  using (bucket_id = 'facturas' and ((storage.foldername(name))[1] = auth.uid()::text or public.es_socio()));

-- Datos iniciales: cliente interno y proyectos administrativos
insert into public.clientes (id, data) values
  ('crdp-interno', '{"nombre":"CRDP interno","rfc":"","tipo":"administrativo","archivado":false}')
on conflict (id) do nothing;
insert into public.proyectos (id, data) values
  ('adm-administracion', '{"clienteId":"crdp-interno","nombre":"Administración interna","categoria":"administrativo","estado":"activo","presupuestoHoras":0}'),
  ('adm-capacitacion',   '{"clienteId":"crdp-interno","nombre":"Capacitación","categoria":"administrativo","estado":"activo","presupuestoHoras":0}'),
  ('adm-negocio',        '{"clienteId":"crdp-interno","nombre":"Desarrollo de negocio","categoria":"administrativo","estado":"activo","presupuestoHoras":0}'),
  ('adm-reuniones',      '{"clienteId":"crdp-interno","nombre":"Reuniones internas","categoria":"administrativo","estado":"activo","presupuestoHoras":0}'),
  ('adm-sistemas',       '{"clienteId":"crdp-interno","nombre":"Sistemas y procesos","categoria":"administrativo","estado":"activo","presupuestoHoras":0}')
on conflict (id) do nothing;

-- Para dar de alta a un socio, después de que cree su cuenta en la app:
-- insert into public.socios_autorizados (user_id, nombre)
--   select id, 'Nombre del socio' from auth.users where email = 'correo.del.socio@dominio';
