'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { money } from '@/lib/logic.mjs';

const KINDS = [
  ['rose', 'Rosa'], ['gerbera', 'Gerbera'], ['sunflower', 'Girasol'], ['tulip', 'Tulipán'], ['lily', 'Lirio'],
  ['carnation', 'Clavel'], ['alstroemeria', 'Alstroemeria'], ['hydrangea', 'Hortensia'], ['generic', 'Otra flor'],
];
const CARD_STYLES = [['classic', 'Clásica'], ['minimal', 'Minimalista'], ['romantic', 'Romántica']];

// Definición de cada sección del panel. Los campos generan el formulario automáticamente.
const SECTIONS = [
  { group: 'Catálogo', id: 'products', label: 'Productos', table: 'products', order: [['sort'], ['created_at', false]],
    title: (r) => r.name, sub: (r, ctx) => `${money(r.price)} · ${ctx.categories.find((c) => c.id === r.category_id)?.name || 'Sin categoría'}`,
    flags: ['available', 'featured', 'active'], defaults: { price: 0, available: true, featured: false, customizable: false, active: true, sort: 0 },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'category_id', l: 'Categoría', t: 'category' },
      { k: 'image_url', l: 'Fotografía', t: 'image' },
      { k: 'description', l: 'Descripción', t: 'textarea' },
      { k: 'price', l: 'Precio (MXN)', t: 'number' },
      { k: 'size', l: 'Tamaño o presentación', t: 'text', hint: 'Ej.: Ramo mediano, 12 rosas' },
      { k: 'available', l: 'Disponible', t: 'bool' },
      { k: 'featured', l: 'Destacado en inicio', t: 'bool' },
      { k: 'customizable', l: 'Permite personalizar', t: 'bool' },
      { k: 'active', l: 'Visible en el catálogo', t: 'bool' },
      { k: 'sort', l: 'Orden (menor = primero)', t: 'number' },
    ] },
  { group: 'Catálogo', id: 'categories', label: 'Categorías', table: 'categories', order: [['sort']],
    title: (r) => r.name, sub: (r) => r.description || '', flags: ['active'], defaults: { sort: 0, active: true },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'description', l: 'Descripción', t: 'textarea' },
      { k: 'image_url', l: 'Fotografía principal', t: 'image' },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
  { group: 'Configurador', id: 'flowers', label: 'Flores', table: 'flowers', order: [['sort']],
    title: (r) => r.name, sub: (r) => `${money(r.price)} por tallo`, flags: ['available', 'active'], defaults: { price: 0, kind: 'rose', base_color: '#c0394b', available: true, active: true, sort: 0 },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'price', l: 'Precio por tallo (MXN)', t: 'number' },
      { k: 'image_url', l: 'Fotografía', t: 'image' },
      { k: 'kind', l: 'Forma en la vista previa', t: 'select', options: KINDS, hint: 'Cómo se dibuja esta flor en "Así se verá tu creación".' },
      { k: 'base_color', l: 'Color natural', t: 'color' },
      { k: 'available', l: 'Disponible', t: 'bool' },
      { k: 'active', l: 'Visible', t: 'bool' },
      { k: 'sort', l: 'Orden', t: 'number' },
    ] },
  { group: 'Configurador', id: 'colors', label: 'Colores', table: 'colors', order: [['sort']],
    title: (r) => r.name, sub: (r) => r.hex, swatch: (r) => r.hex.split(',')[0], flags: ['active'], defaults: { hex: '#cccccc', sort: 0, active: true },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'hex', l: 'Color(es)', t: 'text', hint: 'Un color: #e11d48. Varios (pastel, multicolor): #f6c9d6,#d7c6f0,#fbe7b5' },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
  { group: 'Configurador', id: 'wraps', label: 'Envolturas', table: 'wraps', order: [['sort']],
    title: (r) => r.name, sub: (r) => (Number(r.price) > 0 ? `+ ${money(r.price)}` : 'Incluida'), swatch: (r) => r.paper_hex, flags: ['active'], defaults: { price: 0, paper_hex: '#e9dcc8', sort: 0, active: true },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'price', l: 'Costo adicional (MXN)', t: 'number' },
      { k: 'image_url', l: 'Fotografía', t: 'image' },
      { k: 'paper_hex', l: 'Color del papel (vista previa)', t: 'color' },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
  { group: 'Configurador', id: 'ribbon_types', label: 'Tipos de listón', table: 'ribbon_types', order: [['sort']],
    title: (r) => r.name, sub: (r) => `${Number(r.price) > 0 ? '+ ' + money(r.price) : 'Sin costo'}${r.needs_text ? ' · lleva texto' : ''}`, flags: ['active'], defaults: { price: 0, needs_text: false, sort: 0, active: true },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'price', l: 'Costo adicional (MXN)', t: 'number' },
      { k: 'needs_text', l: 'Pedir texto a imprimir', t: 'bool' },
      { k: 'text_hint', l: 'Indicación del campo de texto', t: 'text' },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
  { group: 'Configurador', id: 'ribbon_colors', label: 'Colores de listón', table: 'ribbon_colors', order: [['sort']],
    title: (r) => r.name, sub: (r) => r.hex, swatch: (r) => r.hex, flags: ['active'], defaults: { hex: '#d9c7a3', sort: 0, active: true },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'hex', l: 'Color', t: 'color' },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
  { group: 'Configurador', id: 'cards', label: 'Tarjetas', table: 'cards', order: [['sort']],
    title: (r) => r.name, sub: (r) => (Number(r.price) > 0 ? `+ ${money(r.price)}` : 'Sin costo'), flags: ['active'], defaults: { price: 0, style: 'classic', sort: 0, active: true },
    fields: [
      { k: 'name', l: 'Nombre', t: 'text', req: true },
      { k: 'price', l: 'Costo adicional (MXN)', t: 'number' },
      { k: 'style', l: 'Estilo de la vista previa', t: 'select', options: CARD_STYLES },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
  { group: 'Configurador', id: 'phrases', label: 'Frases sugeridas', table: 'phrases', order: [['sort']],
    title: (r) => r.text, sub: () => '', flags: ['active'], defaults: { sort: 0, active: true },
    fields: [
      { k: 'text', l: 'Frase', t: 'textarea', req: true },
      { k: 'sort', l: 'Orden', t: 'number' },
      { k: 'active', l: 'Visible', t: 'bool' },
    ] },
];

const FLAG_LABEL = { available: ['Disponible', 'Agotado'], featured: ['Destacado', 'Normal'], active: ['Visible', 'Oculto'] };

export default function AdminApp({ email }) {
  const sb = useMemo(() => createClient(), []);
  const [tab, setTab] = useState('products');
  const [toast, setToast] = useState(null);
  const [categories, setCategories] = useState([]);

  const say = useCallback((msg, isErr) => {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), isErr ? 6000 : 2600);
  }, []);

  useEffect(() => {
    sb.from('categories').select('*').order('sort').then(({ data }) => setCategories(data || []));
  }, [sb, tab]);

  const groups = ['Catálogo', 'Configurador'];
  const section = SECTIONS.find((s) => s.id === tab);

  async function logout() {
    await sb.auth.signOut();
    window.location.href = '/admin/login';
  }

  return (
    <div className="wrap admin-body">
      <div className="admin-top">
        <div><div className="eyebrow" style={{ margin: 0 }}>Panel privado</div><h2 style={{ fontSize: '1.8rem' }}>BAJO EL CEREZO</h2></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="meta">{email}</span>
          <a className="btn small ghost" href="/" target="_blank">Ver sitio</a>
          <button className="btn small ghost" onClick={logout}>Salir</button>
        </div>
      </div>

      <div className="admin-tabs">
        {groups.map((g) => SECTIONS.filter((s) => s.group === g).map((s) => (
          <button key={s.id} className={`chip ${tab === s.id ? 'on' : ''}`} onClick={() => setTab(s.id)}>{s.label}</button>
        )))}
        <button className={`chip ${tab === 'orders' ? 'on' : ''}`} onClick={() => setTab('orders')}>Pedidos</button>
        <button className={`chip ${tab === 'settings' ? 'on' : ''}`} onClick={() => setTab('settings')}>Configuración</button>
      </div>

      {section && <Crud key={section.id} section={section} sb={sb} say={say} categories={categories} />}
      {tab === 'orders' && <Orders sb={sb} say={say} />}
      {tab === 'settings' && <Settings sb={sb} say={say} />}

      {toast && <div className={`toast ${toast.isErr ? 'err' : ''}`}>{toast.msg}</div>}
    </div>
  );
}

/* ---------- Subida de fotografías a Supabase Storage ---------- */
function ImageField({ value, onChange, sb, say, folder }) {
  const [busy, setBusy] = useState(false);
  async function pick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return say('El archivo debe ser una imagen.', true);
    if (file.size > 8 * 1024 * 1024) return say('La imagen pesa más de 8 MB. Usa una más ligera.', true);
    setBusy(true);
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from('fotos').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
    setBusy(false);
    if (error) return say(`No se pudo subir la foto: ${error.message}`, true);
    const { data } = sb.storage.from('fotos').getPublicUrl(path);
    onChange(data.publicUrl);
    say('Foto subida.');
  }
  return (
    <div className="up">
      <div className="thumb">{value && <img src={value} alt="" />}</div>
      <div>
        <input type="file" accept="image/*" onChange={pick} disabled={busy} />
        {busy && <div className="meta">Subiendo…</div>}
        {value && !busy && <div><button type="button" className="btn small ghost" style={{ marginTop: 8 }} onClick={() => onChange(null)}>Quitar foto</button></div>}
      </div>
    </div>
  );
}

function Field({ f, value, onChange, sb, say, categories, folder }) {
  const v = value ?? '';
  return (
    <div className={f.t === 'bool' ? '' : 'field'}>
      {f.t === 'bool' ? (
        <label className="check"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{f.l}</label>
      ) : (
        <>
          <label>{f.l}</label>
          {f.t === 'text' && <input className="input" required={f.req} value={v} onChange={(e) => onChange(e.target.value)} />}
          {f.t === 'textarea' && <textarea className="textarea" required={f.req} value={v} onChange={(e) => onChange(e.target.value)} />}
          {f.t === 'number' && <input className="input" type="number" step="any" min="0" value={v} onChange={(e) => onChange(e.target.value)} />}
          {f.t === 'color' && <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#cccccc'} onChange={(e) => onChange(e.target.value)} style={{ width: 70, height: 40, background: 'none', border: '1px solid var(--line)' }} />}
          {f.t === 'select' && <select className="select" value={v} onChange={(e) => onChange(e.target.value)}>{f.options.map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}</select>}
          {f.t === 'category' && (
            <select className="select" value={v} onChange={(e) => onChange(e.target.value || null)}>
              <option value="">Sin categoría</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          {f.t === 'image' && <ImageField value={value} onChange={onChange} sb={sb} say={say} folder={folder} />}
          {f.hint && <div className="meta" style={{ marginTop: 6 }}>{f.hint}</div>}
        </>
      )}
    </div>
  );
}

/* ---------- CRUD genérico ---------- */
function Crud({ section, sb, say, categories }) {
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const ctx = { categories };

  const load = useCallback(async () => {
    let q = sb.from(section.table).select('*');
    for (const [col, asc = true] of section.order) q = q.order(col, { ascending: asc });
    const { data, error } = await q;
    if (error) say(`No se pudo cargar: ${error.message}`, true);
    setRows(data || []);
  }, [sb, section, say]);
  useEffect(() => { load(); }, [load]);

  const clean = (obj) => {
    const out = {};
    for (const f of section.fields) {
      let v = obj[f.k];
      if (f.t === 'number') v = v === '' || v == null ? 0 : Number(v);
      if (f.t === 'bool') v = !!v;
      if ((f.t === 'text' || f.t === 'textarea') && typeof v === 'string') v = v.trim();
      out[f.k] = v === undefined ? null : v;
    }
    return out;
  };

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const payload = clean(form);
    const res = form.id
      ? await sb.from(section.table).update(payload).eq('id', form.id)
      : await sb.from(section.table).insert(payload);
    setSaving(false);
    if (res.error) return say(`No se guardó: ${res.error.message}`, true);
    say('Guardado.');
    setForm(null);
    load();
  }

  async function remove(r) {
    if (!confirm(`¿Eliminar "${section.title(r)}"? Esta acción no se puede deshacer.`)) return;
    const { error } = await sb.from(section.table).delete().eq('id', r.id);
    if (error) return say(`No se eliminó: ${error.message}`, true);
    say('Eliminado.');
    load();
  }

  async function toggle(r, key) {
    const { error } = await sb.from(section.table).update({ [key]: !r[key] }).eq('id', r.id);
    if (error) return say(error.message, true);
    setRows((list) => list.map((x) => (x.id === r.id ? { ...x, [key]: !r[key] } : x)));
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ fontSize: '2rem' }}>{section.label}</h3>
        <button className="btn solid" onClick={() => setForm({ ...section.defaults })}>+ Agregar</button>
      </div>

      {form && (
        <form className="form fade" onSubmit={save}>
          <h4 style={{ fontSize: '1.5rem' }}>{form.id ? 'Editar' : 'Nuevo'}</h4>
          {section.fields.map((f) => (
            <Field key={f.k} f={f} value={form[f.k]} onChange={(val) => setForm((p) => ({ ...p, [f.k]: val }))} sb={sb} say={say} categories={categories} folder={section.table} />
          ))}
          <div className="actions">
            <button className="btn solid" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
            <button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      )}

      {rows === null ? <p className="empty">Cargando…</p> : rows.length === 0 ? <p className="empty">Aún no hay elementos. Usa “Agregar”.</p> : (
        <div className="list">
          {rows.map((r) => (
            <div className="item" key={r.id}>
              <div className="thumb">
                {r.image_url ? <img src={r.image_url} alt="" /> : section.swatch ? <div style={{ width: '100%', height: '100%', background: section.swatch(r) }} /> : null}
              </div>
              <div className="grow"><b>{section.title(r)}</b><small>{section.sub(r, ctx)}</small></div>
              {(section.flags || []).map((k) => (
                <button key={k} className={`badge ${r[k] ? 'ok' : 'off'}`} style={{ cursor: 'pointer', background: 'none' }} onClick={() => toggle(r, k)} title="Clic para cambiar">
                  {FLAG_LABEL[k][r[k] ? 0 : 1]}
                </button>
              ))}
              <button className="btn small ghost" onClick={() => setForm({ ...r })}>Editar</button>
              <button className="btn small danger" onClick={() => remove(r)}>Eliminar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Pedidos recibidos ---------- */
function Orders({ sb, say }) {
  const [rows, setRows] = useState(null);
  const load = useCallback(async () => {
    const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) say(error.message, true);
    setRows(data || []);
  }, [sb, say]);
  useEffect(() => { load(); }, [load]);

  async function setStatus(r, status) {
    const { error } = await sb.from('orders').update({ status }).eq('id', r.id);
    if (error) return say(error.message, true);
    load();
  }
  async function remove(r) {
    if (!confirm('¿Eliminar este pedido?')) return;
    const { error } = await sb.from('orders').delete().eq('id', r.id);
    if (error) return say(error.message, true);
    load();
  }

  return (
    <div>
      <h3 style={{ fontSize: '2rem' }}>Pedidos</h3>
      <p className="meta">Se registran cuando un cliente presiona “Solicitar mi ramo”. Sirve para consultar el diseño; la conversación continúa en WhatsApp.</p>
      {rows === null ? <p className="empty">Cargando…</p> : rows.length === 0 ? <p className="empty">Aún no hay pedidos registrados.</p> : (
        <div className="list">
          {rows.map((r) => (
            <div className="item" key={r.id}>
              <div className="grow">
                <b>{r.customer_name || 'Sin nombre'} · {money(r.total)}</b>
                <small>{new Date(r.created_at).toLocaleString('es-MX')} · {(r.config?.stems || []).join(', ')}</small>
              </div>
              <select className="select" style={{ width: 150 }} value={r.status} onChange={(e) => setStatus(r, e.target.value)}>
                {['solicitado', 'confirmado', 'anticipo recibido', 'entregado', 'cancelado'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <a className="btn small ghost" href={`/pedido/${r.code}`} target="_blank">Ver diseño</a>
              <button className="btn small danger" onClick={() => remove(r)}>Eliminar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Configuración general ---------- */
const SETTINGS_FIELDS = [
  { g: 'Marca', k: 'business_name', l: 'Nombre del negocio', t: 'text' },
  { g: 'Marca', k: 'logo_url', l: 'Logotipo', t: 'image' },
  { g: 'Marca', k: 'hero_image_url', l: 'Fotografía principal del inicio', t: 'image' },
  { g: 'Textos del sitio', k: 'hero_title', l: 'Frase de bienvenida', t: 'text' },
  { g: 'Textos del sitio', k: 'hero_subtitle', l: 'Subtítulo', t: 'textarea' },
  { g: 'Textos del sitio', k: 'hero_button', l: 'Texto del botón principal', t: 'text' },
  { g: 'Textos del sitio', k: 'featured_title', l: 'Título de productos destacados', t: 'text' },
  { g: 'Textos del sitio', k: 'categories_title', l: 'Título de categorías', t: 'text' },
  { g: 'Textos del sitio', k: 'catalog_title', l: 'Título del catálogo', t: 'text' },
  { g: 'Textos del sitio', k: 'configurator_title', l: 'Título del configurador', t: 'text' },
  { g: 'Textos del sitio', k: 'configurator_intro', l: 'Introducción del configurador', t: 'textarea' },
  { g: 'Textos del sitio', k: 'preview_disclaimer', l: 'Aviso bajo la vista previa', t: 'textarea' },
  { g: 'Textos del sitio', k: 'price_disclaimer', l: 'Aviso de precio estimado', t: 'textarea' },
  { g: 'Contacto', k: 'whatsapp', l: 'WhatsApp (con lada del país, solo números)', t: 'text', hint: 'Ej.: 5219981234567 (52 + 1 + 10 dígitos para México)' },
  { g: 'Contacto', k: 'phone', l: 'Teléfono', t: 'text' },
  { g: 'Contacto', k: 'email', l: 'Correo', t: 'text' },
  { g: 'Contacto', k: 'address', l: 'Dirección', t: 'textarea' },
  { g: 'Contacto', k: 'hours', l: 'Horario', t: 'text' },
  { g: 'Contacto', k: 'map_url', l: 'Enlace de Google Maps', t: 'text' },
  { g: 'Contacto', k: 'about', l: 'Sobre la florería', t: 'textarea' },
  { g: 'Políticas y anticipo', k: 'deposit_percent', l: 'Anticipo (%)', t: 'number' },
  { g: 'Políticas y anticipo', k: 'min_days', l: 'Días mínimos de anticipación', t: 'number' },
  { g: 'Políticas y anticipo', k: 'payment_methods', l: 'Métodos de pago', t: 'text' },
  { g: 'Políticas y anticipo', k: 'policies', l: 'Políticas de compra (una por línea)', t: 'textarea' },
];

function Settings({ sb, say }) {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    sb.from('settings').select('*').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (error) say(error.message, true);
      setS(data || {});
    });
  }, [sb, say]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const payload = { id: 1 };
    for (const f of SETTINGS_FIELDS) {
      let v = s[f.k];
      if (f.t === 'number') v = Math.max(0, Math.min(f.k === 'deposit_percent' ? 100 : 365, Number(v) || 0));
      payload[f.k] = v === undefined ? null : v;
    }
    const { error } = await sb.from('settings').upsert(payload);
    setSaving(false);
    if (error) return say(`No se guardó: ${error.message}`, true);
    say('Configuración guardada. Ya se ve en el sitio.');
  }

  if (!s) return <p className="empty">Cargando…</p>;
  const groups = [...new Set(SETTINGS_FIELDS.map((f) => f.g))];
  return (
    <form onSubmit={save}>
      <h3 style={{ fontSize: '2rem' }}>Configuración</h3>
      {groups.map((g) => (
        <div className="form" key={g} style={{ marginBottom: 20 }}>
          <h4 style={{ fontSize: '1.5rem', color: 'var(--gold)' }}>{g}</h4>
          {SETTINGS_FIELDS.filter((f) => f.g === g).map((f) => (
            <Field key={f.k} f={f} value={s[f.k]} onChange={(v) => setS((p) => ({ ...p, [f.k]: v }))} sb={sb} say={say} categories={[]} folder="config" />
          ))}
        </div>
      ))}
      <button className="btn solid" disabled={saving}>{saving ? 'Guardando…' : 'Guardar configuración'}</button>
    </form>
  );
}
