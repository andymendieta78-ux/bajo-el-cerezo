import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AdminApp from '@/components/admin/AdminApp';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración · BAJO EL CEREZO', robots: { index: false, follow: false } };

export default async function AdminPage() {
  // Segunda verificación en el servidor (además del middleware).
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: row } = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!row) redirect('/admin/login');
  return <AdminApp email={user.email} />;
}
