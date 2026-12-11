'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const sb = createClient();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      return setErr('Correo o contraseña incorrectos.');
    }
    const { data: row } = await sb.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
    if (!row) {
      await sb.auth.signOut();
      setBusy(false);
      return setErr('Esta cuenta no tiene permisos de administración.');
    }
    window.location.href = '/admin';
  }

  return (
    <main className="login">
      <form className="panel" onSubmit={submit}>
        <div className="eyebrow">Panel privado</div>
        <h3>BAJO EL CEREZO</h3>
        <div className="field"><label>Correo</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></div>
        <div className="field"><label>Contraseña</label><input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></div>
        {err && <div className="warn">{err}</div>}
        <div className="nav-steps"><a className="btn ghost" href="/">Volver al sitio</a><button className="btn solid" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button></div>
      </form>
    </main>
  );
}
