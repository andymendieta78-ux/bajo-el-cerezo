import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

// Protege /admin: solo usuarios con sesión Y registrados en la tabla `admins`.
// (La seguridad real de los datos la da RLS en la base de datos; esto evita
// además que los clientes vean siquiera la interfaz del panel.)
export async function middleware(request) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith('/admin') || pathname === '/admin/login') return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const login = () => NextResponse.redirect(new URL('/admin/login', request.url));
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return login();
  const { data: row } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!row) return login();
  return response;
}

export const config = { matcher: ['/admin/:path*'] };
