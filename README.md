# BAJO EL CEREZO · Boutique floral

Catálogo floral + configurador "Crea tu propio ramo" con vista previa, solicitud por WhatsApp y panel de administración privado.

**Tecnología:** Next.js 14 (React) · Supabase (base de datos, login y almacenamiento de fotos) · Vercel (publicación).

---

## Estado real del proyecto (léelo primero)

Este código está **escrito pero no ejecutado de punta a punta**. En el entorno donde lo construí no hay internet para instalar Next.js ni acceso a una cuenta de Supabase, así que **nunca lo vi corriendo en un navegador contra una base de datos real**. Lo que sí se verificó:

| # | Prueba que pediste | Estado |
|---|---|---|
| 1 | Agregar productos desde el administrador | **Escrito, NO probado.** Requiere Supabase. |
| 2 | Subir fotografías | **Escrito, NO probado.** Requiere Supabase Storage. |
| 3 | Cambiar precios | **Escrito, NO probado** en el panel. El cálculo de precios con precios editados sí está probado (prueba automática). |
| 4 | El catálogo se actualiza solo | **Escrito, NO probado.** La página lee la base de datos en cada visita. |
| 5 | El configurador combina flores | **Lógica probada** (prueba automática). La interfaz no se probó en navegador. |
| 6 | El precio cambia con las selecciones | **Probado** (prueba automática del cálculo). |
| 7 | La vista previa se actualiza | **Parcial.** Rendericé y revisé la imagen del ramo con distintas combinaciones (flores, colores, papel, listón, texto). No probé el cambio en vivo dentro del navegador. |
| 8 | Listón y dedicatoria personalizables | **Parcial.** El texto del listón se dibuja en la vista previa (revisado) y entra al mensaje (probado). Los campos de la interfaz no se probaron en navegador. |
| 9 | El pedido llega a WhatsApp | **Parcial.** El mensaje y el enlace `wa.me` se generan correctamente (probado, incluida la codificación). No abrí WhatsApp de verdad. |
| 10 | La información persiste | **NO probado.** La persistencia depende de Supabase. El borrador del configurador se guarda en el navegador del cliente (tampoco probado). |

Además: la sintaxis de los 17 archivos de código se revisó sin errores, pero **no se ha compilado con `next build`**. Es probable que al primer arranque aparezca algún ajuste menor; si pasa, el mensaje de error dirá el archivo exacto.

**No incluido:**
- **Fotografías.** No traigo fotos profesionales de flores: las subes tú desde el panel. Mientras tanto se muestran marcos con el nombre.
- **Cobro en línea con Mercado Pago.** Solo aparece como política y método de pago; no hay botón de pago integrado.
- **Imágenes generadas con IA.** La vista previa es un montaje ilustrado (SVG) y así lo indica el sitio.

---

## Qué necesitas crear (todo tiene plan gratuito para empezar)

1. Cuenta en **Supabase** (https://supabase.com)
2. Cuenta en **Netlify** (https://www.netlify.com) o en **Vercel** (https://vercel.com), y una cuenta de **GitHub**, para publicar. Revisa los términos de cada plan gratuito antes de usarlo para un negocio.
3. **Node.js 18 o superior** en tu computadora, solo si quieres probarlo localmente

---

## Paso a paso

### 1. Base de datos
1. En Supabase: **New project**. Guarda la contraseña de la base de datos.
2. Abre **SQL Editor → New query**, pega **todo** `supabase/schema.sql` y presiona **Run**.
   Crea las tablas, la seguridad, el almacén de fotos (`fotos`) y los datos iniciales (categorías, flores, colores, envolturas, listones, tarjetas y frases).

### 2. Tu usuario administrador
1. **Authentication → Users → Add user → Create new user**: tu correo y contraseña. Marca **Auto Confirm User**.
2. En **SQL Editor** ejecuta (con tu correo):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'tu-correo@ejemplo.com';
   ```
3. Recomendado: **Authentication → Sign In / Providers → Email** y desactiva "Allow new users to sign up". Aunque alguien se registrara no tendría acceso al panel, pero así no se acumulan cuentas.

### 3. Claves
En **Project Settings → API** copia:
- **Project URL**
- **anon public key**

Usa solo la clave `anon`. **Nunca** pongas la `service_role` en este proyecto.

### 4. Probarlo en tu computadora (opcional)
```bash
cp .env.example .env.local     # y pega tus claves
npm install
npm test                       # pruebas de la lógica de precios y WhatsApp
npm run dev                    # abre http://localhost:3000
```
El panel está en `http://localhost:3000/admin`.

### 5. Publicar (Netlify o Vercel)
Funciona con cualquier servicio que ejecute Next.js. **No he probado ninguno**: el proyecto no se ha publicado todavía.

1. Sube esta carpeta a un repositorio de GitHub.
2. **Netlify:** en el panel, agrega un sitio nuevo importando el repositorio de GitHub. Netlify lista Next.js como framework compatible. **Vercel:** **Add New → Project** y elige el repositorio.
3. Agrega estas **variables de entorno** (en Netlify: configuración del sitio → Environment variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (la dirección de tu sitio, p. ej. `https://bajo-el-cerezo.netlify.app`; se usa en el enlace de vista previa del mensaje de WhatsApp. Si aún no la conoces, publica una vez, copia la dirección que te den y vuelve a publicar con ella.)
4. **Deploy**.

**Costos (consultados el 9 dic 2026 en las páginas oficiales):**
- **Netlify:** plan Free de $0, con límites mensuales fijos. Según su página, al llegar al límite el sitio se pausa hasta el siguiente ciclo y no cobra. Esa página no menciona restricción de uso comercial, pero revisa sus términos.
- **Vercel:** el plan Hobby es gratis. Su plan Pro cuesta $20 USD por usuario al mes. No pude confirmar en las páginas que leí si Hobby permite uso comercial; revisa sus Términos de Servicio.

### 6. Primer uso del panel (`/admin`)
1. Entra con tu correo y contraseña.
2. **Configuración:** sube tu logotipo y la fotografía principal; escribe tu **número de WhatsApp** (solo números, con lada de país: `5219981234567`), dirección, horario, anticipo y políticas.
3. **Productos:** agrega arreglos con foto, precio, descripción y categoría. Marca "Destacado" para que salgan en el inicio.
4. **Flores, Envolturas, Tipos de listón, Tarjetas, Frases:** ajusta precios y fotos de lo que ofrece el configurador.

---

## Cómo está protegido el panel

- `/admin` exige sesión **y** que el usuario esté en la tabla `admins` (middleware + verificación en el servidor).
- La protección real está en la base de datos (**Row Level Security**): el público solo puede **leer** el contenido y **crear** pedidos; solo los administradores pueden crear, editar o borrar productos, precios, fotos y configuración. Aunque alguien conociera la API, no podría modificarlos.
- Los pedidos solo los lee el administrador. El enlace de vista previa funciona únicamente si se conoce su código aleatorio.

**Limitaciones conocidas:** cualquiera puede crear registros en `orders` (es necesario para que el configurador funcione sin login), así que un bot podría llenar la tabla de basura; no hay límite de frecuencia. Los productos "ocultos" no aparecen en el sitio, pero sus datos siguen siendo legibles vía API: no guardes información confidencial en ellos.

---

## Estructura

```
app/                  páginas (inicio, /pedido/[code], /admin, /admin/login)
components/           catálogo, configurador, vista previa del ramo, panel
lib/logic.mjs         precios, mensaje de WhatsApp (con pruebas)
lib/supabase/         conexión a Supabase
supabase/schema.sql   tablas, seguridad, almacén de fotos, datos iniciales
tests/                pruebas automáticas (npm test)
```
