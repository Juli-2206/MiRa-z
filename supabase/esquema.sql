-- =====================================================================
-- MiRaíz · Esquema de base de datos (PostgreSQL en Supabase)
-- Ejecutar completo, una sola vez, en: Supabase → SQL Editor → New query
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------

-- Datos públicos de cada usuario (los ve cualquier visitante)
create table if not exists public.perfiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  nombre        text not null check (char_length(nombre) between 2 and 80),
  rol           text not null check (rol in ('agricultor', 'comprador')),
  departamento  text not null,
  municipio     text not null default '',
  vereda        text,
  bio           text check (char_length(bio) <= 300),
  creado_en     timestamptz not null default now()
);

-- Celular: dato privado, separado de los datos públicos.
-- Solo lo ve su dueño, o un comprador que ya mostró interés (función marcar_interes).
create table if not exists public.contactos (
  id       uuid primary key references public.perfiles (id) on delete cascade,
  celular  text not null check (celular ~ '^3[0-9]{9}$')
);

create table if not exists public.productos (
  id              bigint generated always as identity primary key,
  agricultor_id   uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 2 and 80),
  categoria       text not null check (categoria in ('Frutas', 'Hortalizas', 'Verduras', 'Flores', 'Cárnicos', 'Abonos y fertilizantes')),
  precio          integer check (precio between 1 and 99999999),
  unidad          text not null default 'kg' check (unidad in ('kg', 'unidad')),
  estado          text not null default 'venta' check (estado in ('venta', 'exhibicion')),
  departamento    text not null,
  municipio       text not null,
  descripcion     text check (char_length(descripcion) <= 300),
  foto_url        text,
  arte            text,             -- ilustración de respaldo cuando no hay foto
  visitas         integer not null default 0,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint precio_obligatorio_en_venta check (estado = 'exhibicion' or precio is not null)
);
create index if not exists productos_recientes_idx on public.productos (creado_en desc);
create index if not exists productos_categoria_idx on public.productos (categoria);
create index if not exists productos_departamento_idx on public.productos (departamento);
create index if not exists productos_agricultor_idx on public.productos (agricultor_id);

-- "Me interesa": un comprador solo puede marcar una vez cada producto
create table if not exists public.intereses (
  id            bigint generated always as identity primary key,
  producto_id   bigint not null references public.productos (id) on delete cascade,
  comprador_id  uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  leido         boolean not null default false,
  creado_en     timestamptz not null default now(),
  unique (producto_id, comprador_id)
);
create index if not exists intereses_producto_idx on public.intereses (producto_id);

create table if not exists public.comentarios (
  id           bigint generated always as identity primary key,
  producto_id  bigint not null references public.productos (id) on delete cascade,
  autor_id     uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  texto        text not null check (char_length(texto) between 1 and 300),
  leido        boolean not null default false,
  creado_en    timestamptz not null default now()
);
create index if not exists comentarios_producto_idx on public.comentarios (producto_id);

-- ---------------------------------------------------------------------
-- 2. Disparadores
-- ---------------------------------------------------------------------

-- Al registrarse, crea el perfil y el contacto con los datos del formulario
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre, rol, departamento, municipio)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), 'Usuario'),
    coalesce(nullif(new.raw_user_meta_data ->> 'rol', ''), 'comprador'),
    coalesce(nullif(new.raw_user_meta_data ->> 'departamento', ''), 'Cundinamarca'),
    coalesce(new.raw_user_meta_data ->> 'municipio', '')
  );
  if coalesce(new.raw_user_meta_data ->> 'celular', '') <> '' then
    insert into public.contactos (id, celular) values (new.id, new.raw_user_meta_data ->> 'celular');
  end if;
  return new;
end;
$$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

create or replace function public.marcar_actualizado()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists productos_actualizado on public.productos;
create trigger productos_actualizado
  before update on public.productos
  for each row execute function public.marcar_actualizado();

-- ---------------------------------------------------------------------
-- 3. Seguridad por filas (RLS)
-- ---------------------------------------------------------------------
alter table public.perfiles    enable row level security;
alter table public.contactos   enable row level security;
alter table public.productos   enable row level security;
alter table public.intereses   enable row level security;
alter table public.comentarios enable row level security;

-- Perfiles: lectura pública; cada quien edita el suyo
drop policy if exists "perfiles_lectura" on public.perfiles;
create policy "perfiles_lectura" on public.perfiles for select to anon, authenticated using (true);
drop policy if exists "perfiles_edicion" on public.perfiles;
create policy "perfiles_edicion" on public.perfiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Contactos: solo el dueño
drop policy if exists "contactos_propios" on public.contactos;
create policy "contactos_propios" on public.contactos for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Productos: lectura pública; solo agricultores publican; cada quien gestiona los suyos
drop policy if exists "productos_lectura" on public.productos;
create policy "productos_lectura" on public.productos for select to anon, authenticated using (true);
drop policy if exists "productos_crear" on public.productos;
create policy "productos_crear" on public.productos for insert to authenticated
  with check (
    agricultor_id = auth.uid()
    and exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'agricultor')
  );
drop policy if exists "productos_editar" on public.productos;
create policy "productos_editar" on public.productos for update to authenticated
  using (agricultor_id = auth.uid()) with check (agricultor_id = auth.uid());
drop policy if exists "productos_eliminar" on public.productos;
create policy "productos_eliminar" on public.productos for delete to authenticated
  using (agricultor_id = auth.uid());

-- Intereses: los ve el comprador que lo marcó y el agricultor dueño del producto
drop policy if exists "intereses_lectura" on public.intereses;
create policy "intereses_lectura" on public.intereses for select to authenticated
  using (
    comprador_id = auth.uid()
    or exists (select 1 from public.productos p where p.id = producto_id and p.agricultor_id = auth.uid())
  );
drop policy if exists "intereses_crear" on public.intereses;
create policy "intereses_crear" on public.intereses for insert to authenticated
  with check (comprador_id = auth.uid());
drop policy if exists "intereses_marcar_leido" on public.intereses;
create policy "intereses_marcar_leido" on public.intereses for update to authenticated
  using (exists (select 1 from public.productos p where p.id = producto_id and p.agricultor_id = auth.uid()));
drop policy if exists "intereses_retirar" on public.intereses;
create policy "intereses_retirar" on public.intereses for delete to authenticated
  using (comprador_id = auth.uid());

-- Comentarios: lectura pública; publicar con sesión; el agricultor marca como leídos los de sus productos
drop policy if exists "comentarios_lectura" on public.comentarios;
create policy "comentarios_lectura" on public.comentarios for select to anon, authenticated using (true);
drop policy if exists "comentarios_crear" on public.comentarios;
create policy "comentarios_crear" on public.comentarios for insert to authenticated
  with check (autor_id = auth.uid());
drop policy if exists "comentarios_marcar_leido" on public.comentarios;
create policy "comentarios_marcar_leido" on public.comentarios for update to authenticated
  using (exists (select 1 from public.productos p where p.id = producto_id and p.agricultor_id = auth.uid()));
drop policy if exists "comentarios_eliminar" on public.comentarios;
create policy "comentarios_eliminar" on public.comentarios for delete to authenticated
  using (autor_id = auth.uid());

-- ---------------------------------------------------------------------
-- 4. Funciones que usa la aplicación
-- ---------------------------------------------------------------------

-- "Me interesa": registra el interés y devuelve el celular del agricultor
create or replace function public.marcar_interes(p_producto bigint)
returns table (celular text, agricultor text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para mostrar interés.';
  end if;
  if not exists (select 1 from productos where id = p_producto and estado = 'venta') then
    raise exception 'Este producto no está a la venta.';
  end if;
  insert into intereses (producto_id, comprador_id)
  values (p_producto, auth.uid())
  on conflict (producto_id, comprador_id) do nothing;

  return query
    select c.celular, pf.nombre
    from productos p
    join perfiles pf on pf.id = p.agricultor_id
    left join contactos c on c.id = p.agricultor_id
    where p.id = p_producto;
end;
$$;

-- "Mis intereses": productos que marcó el comprador, con el celular del agricultor
create or replace function public.mis_intereses()
returns table (producto_id bigint, celular text, creado_en timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select i.producto_id, c.celular, i.creado_en
  from intereses i
  join productos p on p.id = i.producto_id
  left join contactos c on c.id = p.agricultor_id
  where i.comprador_id = auth.uid()
  order by i.creado_en desc;
$$;

-- Cuenta una visita al abrir el detalle de un producto
create or replace function public.sumar_visita(p_producto bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update productos set visitas = visitas + 1 where id = p_producto;
$$;

-- Número de interesados por producto, solo para el agricultor dueño
create or replace function public.resumen_mis_productos()
returns table (producto_id bigint, interesados bigint, comentarios bigint)
language sql
stable
security definer
set search_path = public
as $$
  select p.id,
         (select count(*) from intereses i where i.producto_id = p.id),
         (select count(*) from comentarios c where c.producto_id = p.id)
  from productos p
  where p.agricultor_id = auth.uid();
$$;

revoke all on function public.marcar_interes(bigint) from public, anon;
revoke all on function public.mis_intereses() from public, anon;
revoke all on function public.resumen_mis_productos() from public, anon;
grant execute on function public.marcar_interes(bigint) to authenticated;
grant execute on function public.mis_intereses() to authenticated;
grant execute on function public.resumen_mis_productos() to authenticated;
grant execute on function public.sumar_visita(bigint) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Fotos de productos (Storage)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

drop policy if exists "fotos_lectura" on storage.objects;
create policy "fotos_lectura" on storage.objects for select to anon, authenticated
  using (bucket_id = 'productos');
drop policy if exists "fotos_subir_propias" on storage.objects;
create policy "fotos_subir_propias" on storage.objects for insert to authenticated
  with check (bucket_id = 'productos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos_borrar_propias" on storage.objects;
create policy "fotos_borrar_propias" on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- 6. Avisos en tiempo real
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'intereses') then
    alter publication supabase_realtime add table public.intereses;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'comentarios') then
    alter publication supabase_realtime add table public.comentarios;
  end if;
end;
$$;
