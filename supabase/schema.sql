-- =====================================================================
-- BAJO EL CEREZO - Esquema de base de datos para Supabase
-- Ejecuta TODO este archivo en Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------- Administradores ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Configuración general (una sola fila) ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  business_name text default 'BAJO EL CEREZO',
  logo_url text,
  hero_image_url text,
  hero_title text default 'Flores que cuentan lo que las palabras no pueden',
  hero_subtitle text default 'Boutique floral de diseño. Cada ramo, creado a tu medida.',
  hero_button text default 'Descubrir colección',
  featured_title text default 'Selección destacada',
  categories_title text default 'Explora por categoría',
  catalog_title text default 'Catálogo',
  configurator_title text default 'Crea tu propio ramo',
  configurator_intro text default 'Elige tus flores, colores, envoltura, listón y dedicatoria. Mira cómo se verá y solicítalo por WhatsApp.',
  whatsapp text default '521XXXXXXXXXX',
  phone text default '',
  email text default '',
  address text default 'Dirección de la florería',
  hours text default 'Lunes a sábado, 9:00 a 19:00',
  map_url text default '',
  about text default 'Somos una florería boutique. Diseñamos arreglos únicos con flores frescas y materiales cuidadosamente seleccionados.',
  policies text default E'Los pedidos se realizan con mínimo 2 días de anticipación.\nSe solicita un anticipo del 60% para confirmar el pedido.\nMétodos de pago: efectivo y Mercado Pago.\nLos arreglos están sujetos a disponibilidad de flores y materiales.',
  deposit_percent int default 60 check (deposit_percent between 0 and 100),
  min_days int default 2 check (min_days >= 0),
  payment_methods text default 'Efectivo y Mercado Pago',
  price_disclaimer text default 'El precio final puede variar según disponibilidad de flores y confirmación de la florería.',
  preview_disclaimer text default 'Montaje ilustrativo: es una referencia visual, no una fotografía exacta del arreglo final.'
);
insert into public.settings (id) values (1) on conflict do nothing;

-- ---------- Catálogo ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text,
  description text,
  image_url text,
  sort int default 0,
  active boolean default true
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text,
  price numeric(10,2) not null default 0,
  size text,
  image_url text,
  available boolean default true,
  featured boolean default false,
  customizable boolean default false,
  active boolean default true,
  sort int default 0,
  created_at timestamptz default now()
);

-- ---------- Configurador ----------
create table if not exists public.flowers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text default 'rose',            -- forma en la vista previa: rose, gerbera, sunflower, tulip, lily, carnation, alstroemeria, hydrangea, generic
  price numeric(10,2) not null default 0,  -- precio por tallo
  base_color text default '#c0394b',   -- color por defecto en la vista previa
  image_url text,
  available boolean default true,
  active boolean default true,
  sort int default 0
);

create table if not exists public.colors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  hex text not null,                   -- "#e11d48" o varios separados por coma (pastel, multicolor)
  sort int default 0,
  active boolean default true
);

create table if not exists public.wraps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) default 0,
  paper_hex text default '#e9dcc8',
  image_url text,
  sort int default 0,
  active boolean default true
);

create table if not exists public.ribbon_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) default 0,
  needs_text boolean default false,
  text_hint text,
  sort int default 0,
  active boolean default true
);

create table if not exists public.ribbon_colors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  hex text not null,
  sort int default 0,
  active boolean default true
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) default 0,
  style text default 'classic',        -- classic, minimal, romantic
  image_url text,
  sort int default 0,
  active boolean default true
);

create table if not exists public.phrases (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  sort int default 0,
  active boolean default true
);

-- ---------- Pedidos (solicitudes enviadas por WhatsApp) ----------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  customer_name text,
  config jsonb not null,
  total numeric(10,2),
  created_at timestamptz default now(),
  status text default 'solicitado'
);

-- =====================================================================
-- SEGURIDAD (Row Level Security)
-- Público: solo LEE lo activo. Escribir: solo administradores.
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array['settings','categories','products','flowers','colors','wraps','ribbon_types','ribbon_colors','cards','phrases'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('create policy "admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

alter table public.admins enable row level security;
drop policy if exists "admin reads self" on public.admins;
create policy "admin reads self" on public.admins for select using (user_id = auth.uid());

alter table public.orders enable row level security;
drop policy if exists "anyone inserts order" on public.orders;
drop policy if exists "admin manages orders" on public.orders;
create policy "anyone inserts order" on public.orders for insert
  with check (jsonb_typeof(config) = 'object' and length(config::text) < 20000);
create policy "admin manages orders" on public.orders for all
  using (public.is_admin()) with check (public.is_admin());

-- Consulta pública de UN pedido por su código (para el enlace de vista previa)
create or replace function public.get_order_by_code(p_code text)
returns table (code text, customer_name text, config jsonb, total numeric, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select o.code, o.customer_name, o.config, o.total, o.created_at
  from public.orders o where o.code = p_code limit 1;
$$;
grant execute on function public.get_order_by_code(text) to anon, authenticated;

-- =====================================================================
-- ALMACENAMIENTO DE FOTOS (Supabase Storage)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;

drop policy if exists "fotos public read" on storage.objects;
drop policy if exists "fotos admin insert" on storage.objects;
drop policy if exists "fotos admin update" on storage.objects;
drop policy if exists "fotos admin delete" on storage.objects;
create policy "fotos public read" on storage.objects for select using (bucket_id = 'fotos');
create policy "fotos admin insert" on storage.objects for insert with check (bucket_id = 'fotos' and public.is_admin());
create policy "fotos admin update" on storage.objects for update using (bucket_id = 'fotos' and public.is_admin());
create policy "fotos admin delete" on storage.objects for delete using (bucket_id = 'fotos' and public.is_admin());

-- =====================================================================
-- DATOS INICIALES (puedes cambiarlos o borrarlos desde el panel)
-- =====================================================================
insert into public.categories (name, slug, sort) values
  ('Ramos de rosas','ramos-de-rosas',1),
  ('Ramos de gerberas','ramos-de-gerberas',2),
  ('Ramos mixtos','ramos-mixtos',3),
  ('Arreglos florales','arreglos-florales',4),
  ('Cajas florales','cajas-florales',5),
  ('Diseños especiales','disenos-especiales',6),
  ('Colecciones de temporada','colecciones-de-temporada',7)
on conflict do nothing;

insert into public.flowers (name, kind, price, base_color, sort) values
  ('Rosas','rose',25,'#b8213a',1),
  ('Gerberas','gerbera',22,'#f08a24',2),
  ('Girasoles','sunflower',35,'#f2b705',3),
  ('Tulipanes','tulip',30,'#e86a92',4),
  ('Lirios','lily',40,'#f4f0ea',5),
  ('Claveles','carnation',12,'#e0527a',6),
  ('Alstroemerias','alstroemeria',15,'#d98cc4',7),
  ('Hortensias','hydrangea',45,'#9aa8e6',8),
  ('Flores de temporada','generic',20,'#c9a0dc',9);

insert into public.colors (name, hex, sort) values
  ('Rojo','#b8213a',1),
  ('Rosa','#e86a92',2),
  ('Blanco','#f5f1ea',3),
  ('Amarillo','#f2c230',4),
  ('Lila','#b99be0',5),
  ('Naranja','#f08a24',6),
  ('Tonos pastel','#f6c9d6,#d7c6f0,#fbe7b5,#cfe8e0',7),
  ('Multicolor','#b8213a,#f2c230,#e86a92,#7ab87a,#8a6fd1,#f08a24',8);

insert into public.wraps (name, price, paper_hex, sort) values
  ('Papel coreano',40,'#f1e4d4',1),
  ('Papel mate',30,'#2b2b2b',2),
  ('Papel kraft',20,'#b58a5c',3),
  ('Papel estilo coreano premium',70,'#e8d9ef',4),
  ('Envoltura minimalista',25,'#ffffff',5),
  ('Envoltura personalizada',90,'#d9c7a3',6);

insert into public.ribbon_types (name, price, needs_text, text_hint, sort) values
  ('Sin listón personalizado',0,false,null,1),
  ('Listón liso',15,false,null,2),
  ('Listón con impresión personalizada',60,true,'Texto a imprimir',3),
  ('Listón con nombre',50,true,'Nombre a imprimir',4),
  ('Listón con frase',60,true,'Frase a imprimir',5);

insert into public.ribbon_colors (name, hex, sort) values
  ('Champagne','#d9c7a3',1),
  ('Negro','#111111',2),
  ('Rojo','#b8213a',3),
  ('Rosa','#f0a6bd',4),
  ('Blanco','#f5f1ea',5),
  ('Dorado','#c9a24b',6);

insert into public.cards (name, price, style, sort) values
  ('Tarjeta clásica',0,'classic',1),
  ('Tarjeta minimalista',0,'minimal',2),
  ('Tarjeta romántica',10,'romantic',3);

insert into public.phrases (text, sort) values
  ('Para ti, con todo mi cariño.',1),
  ('Gracias por existir.',2),
  ('Feliz cumpleaños, que florezcan todos tus sueños.',3),
  ('Te quiero más de lo que estas flores pueden decir.',4),
  ('Con amor, hoy y siempre.',5),
  ('Eres mi razón favorita para sonreír.',6);

-- =====================================================================
-- DESPUÉS de crear tu usuario en Authentication > Users, ejecuta
-- (cambia el correo por el tuyo):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'tu-correo@ejemplo.com';
-- =====================================================================
