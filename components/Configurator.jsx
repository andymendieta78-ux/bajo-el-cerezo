'use client';
import { useEffect, useMemo, useState } from 'react';
import BouquetPreview from './BouquetPreview';
import { Photo } from './ui';
import { createClient } from '@/lib/supabase/client';
import {
  money, hexList, computeQuote, assignStemColors, buildWhatsAppMessage, whatsappUrl, minOrderDate,
} from '@/lib/logic.mjs';

const STEPS = ['Flores', 'Colores', 'Envoltura', 'Listón', 'Dedicatoria', 'Tu creación'];
const DRAFT_KEY = 'bec-draft-v1';

export default function Configurator({ data }) {
  const { flowers, colors, wraps, ribbonTypes, ribbonColors, cards, phrases, settings } = data;

  const initial = useMemo(
    () => ({
      step: 0,
      stems: {},
      colorIds: [],
      wrapId: wraps[0]?.id || null,
      ribbonTypeId: ribbonTypes[0]?.id || null,
      ribbonColorId: ribbonColors[0]?.id || null,
      ribbonText: '',
      cardId: cards[0]?.id || null,
      message: '',
      from: '',
      to: '',
      name: '',
      date: '',
    }),
    [wraps, ribbonTypes, ribbonColors, cards]
  );
  const [s, setS] = useState(initial);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (patch) => setS((p) => ({ ...p, ...patch }));

  // Recuperar borrador guardado en este dispositivo
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const valid = (list, id) => list.some((x) => x.id === id);
        setS({
          ...initial,
          ...d,
          stems: Object.fromEntries(Object.entries(d.stems || {}).filter(([id]) => valid(flowers, id))),
          colorIds: (d.colorIds || []).filter((id) => valid(colors, id)),
          wrapId: valid(wraps, d.wrapId) ? d.wrapId : initial.wrapId,
          ribbonTypeId: valid(ribbonTypes, d.ribbonTypeId) ? d.ribbonTypeId : initial.ribbonTypeId,
          ribbonColorId: valid(ribbonColors, d.ribbonColorId) ? d.ribbonColorId : initial.ribbonColorId,
          cardId: valid(cards, d.cardId) ? d.cardId : initial.cardId,
        });
      }
    } catch {}
    setReady(true);
  }, [initial, flowers, colors, wraps, ribbonTypes, ribbonColors, cards]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(s)); } catch {}
  }, [s, ready]);

  const sel = {
    stems: s.stems, wrapId: s.wrapId, ribbonTypeId: s.ribbonTypeId, ribbonColorId: s.ribbonColorId, cardId: s.cardId,
  };
  const quote = useMemo(() => computeQuote(sel, data), [s, data]); // eslint-disable-line
  const chosenColors = colors.filter((c) => s.colorIds.includes(c.id));
  const wrap = wraps.find((w) => w.id === s.wrapId);
  const rType = ribbonTypes.find((r) => r.id === s.ribbonTypeId);
  const rColor = ribbonColors.find((c) => c.id === s.ribbonColorId);
  const card = cards.find((c) => c.id === s.cardId);
  const ribbonVisible = rType && (Number(rType.price) > 0 || rType.needs_text);
  const ribbonText = rType?.needs_text ? s.ribbonText : '';

  const stemList = useMemo(() => {
    const list = flowers.filter((f) => (s.stems[f.id] || 0) > 0).map((f) => ({ ...f, qty: s.stems[f.id] }));
    return assignStemColors(list, chosenColors.map((c) => c.hex));
  }, [s.stems, s.colorIds, flowers, colors]); // eslint-disable-line

  const setQty = (id, d) => {
    const q = Math.max(0, Math.min(99, (s.stems[id] || 0) + d));
    set({ stems: { ...s.stems, [id]: q } });
  };
  const toggleColor = (id) =>
    set({ colorIds: s.colorIds.includes(id) ? s.colorIds.filter((x) => x !== id) : [...s.colorIds, id] });

  const reset = () => { setS({ ...initial }); setErr(''); };

  const canNext = s.step === 0 ? quote.stemCount > 0 : true;

  async function request() {
    setErr('');
    if (!s.name.trim()) return setErr('Escribe tu nombre para enviar el pedido.');
    if (quote.stemCount === 0) return setErr('Agrega al menos una flor.');
    if (rType?.needs_text && !s.ribbonText.trim()) return setErr('Escribe el texto de tu listón o elige otro tipo de listón.');
    setBusy(true);
    const win = window.open('', '_blank');
    let previewUrl = '';
    try {
      const sb = createClient();
      const config = {
        stems: quote.lines.filter((l) => l.kind === 'flor').map((l) => l.label),
        colors: chosenColors.map((c) => c.name),
        wrap: wrap ? { name: wrap.name, hex: wrap.paper_hex } : null,
        ribbon: rType ? { type: rType.name, color: rColor?.name, hex: rColor?.hex, text: ribbonText, visible: !!ribbonVisible } : null,
        card: card?.name || null,
        message: s.message, from: s.from, to: s.to, date: s.date,
        lines: quote.lines,
        render: stemList.map((x) => ({ kind: x.kind, color: x.color })),
      };
      // El código se genera aquí: los clientes pueden INSERTAR pedidos pero no leerlos (RLS),
      // así que no se puede pedir el registro de vuelta con .select().
      const bytes = new Uint8Array(8);
      crypto.getRandomValues(bytes);
      const code = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
      const { error } = await sb
        .from('orders')
        .insert({ code, customer_name: s.name, config, total: quote.total });
      if (!error) previewUrl = `${process.env.NEXT_PUBLIC_SITE_URL || window.location.origin}/pedido/${code}`;
    } catch {}
    const text = buildWhatsAppMessage({
      customer: { name: s.name, date: s.date },
      sel, data, quote, colors: chosenColors,
      texts: { ribbonText, message: s.message, from: s.from, to: s.to },
      previewUrl, settings,
    });
    const url = whatsappUrl(settings.whatsapp, text);
    if (win) win.location.href = url; else window.location.href = url;
    setBusy(false);
  }

  const phraseOn = (t) => s.message === t;
  const minDate = minOrderDate(settings.min_days);
  const total = quote.total;

  return (
    <section id="crea-tu-ramo" className="section cfg">
      <div className="wrap">
        <div className="eyebrow">Personalización</div>
        <h2 className="title">{settings.configurator_title || 'Crea tu propio ramo'}</h2>
        <hr className="rule" />
        <p className="lead">{settings.configurator_intro}</p>

        <div className="cfg-layout">
          <div>
            <div className="steps">
              {STEPS.map((t, i) => (
                <button key={t} className={`step-pill ${s.step === i ? 'on' : ''} ${i < s.step ? 'done' : ''}`} onClick={() => set({ step: i })}>
                  {i + 1}. {t}
                </button>
              ))}
            </div>

            <div className="panel fade" key={s.step}>
              {s.step === 0 && (
                <>
                  <h3>Elige tus flores</h3>
                  <p className="lead">Combina los tipos que quieras. Precio por tallo.</p>
                  {flowers.length === 0 && <p className="empty">Aún no hay flores configuradas.</p>}
                  <div className="opts">
                    {flowers.map((f) => (
                      <div key={f.id} className={`flower ${s.stems[f.id] > 0 ? 'has' : ''} ${!f.available ? 'off' : ''}`}>
                        <div className="ph"><Photo src={f.image_url} alt={f.name} label={f.name} /></div>
                        <div className="t">
                          {f.name}
                          <small>{money(f.price)} / tallo</small>
                          {!f.available && <small style={{ color: 'var(--danger)' }}>No disponible</small>}
                        </div>
                        <div className="qty">
                          <button aria-label={`Quitar ${f.name}`} onClick={() => setQty(f.id, -1)} disabled={!f.available}>−</button>
                          <span>{s.stems[f.id] || 0}</span>
                          <button aria-label={`Agregar ${f.name}`} onClick={() => setQty(f.id, 1)} disabled={!f.available}>+</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {s.step === 1 && (
                <>
                  <h3>Elige los colores</h3>
                  <p className="lead">Puedes seleccionar más de uno. Las flores del ramo adoptarán esta paleta.</p>
                  <div className="opts">
                    {colors.map((c) => {
                      const hs = hexList(c.hex);
                      return (
                        <button key={c.id} className={`opt ${s.colorIds.includes(c.id) ? 'on' : ''}`} onClick={() => toggleColor(c.id)}>
                          <div className="swatch" style={{ background: hs.length > 1 ? `linear-gradient(90deg, ${hs.join(',')})` : hs[0] }} />
                          <div className="t">{c.name}</div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="note">Si no eliges ningún color, se usan los tonos naturales de cada flor.</p>
                </>
              )}

              {s.step === 2 && (
                <>
                  <h3>Elige el envoltorio</h3>
                  <div className="opts">
                    {wraps.map((w) => (
                      <button key={w.id} className={`opt ${s.wrapId === w.id ? 'on' : ''}`} onClick={() => set({ wrapId: w.id })}>
                        <div className="ph">
                          {w.image_url ? <img src={w.image_url} alt={w.name} /> : <div className="swatch" style={{ background: w.paper_hex }} />}
                        </div>
                        <div className="t">{w.name}<small>{Number(w.price) > 0 ? `+ ${money(w.price)}` : 'Incluido'}</small></div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {s.step === 3 && (
                <>
                  <h3>Elige el listón</h3>
                  <div className="phrases">
                    {ribbonTypes.map((r) => (
                      <button key={r.id} className={`phrase ${s.ribbonTypeId === r.id ? 'on' : ''}`} onClick={() => set({ ribbonTypeId: r.id })}>
                        {r.name} {Number(r.price) > 0 ? `· + ${money(r.price)}` : ''}
                      </button>
                    ))}
                  </div>
                  {rType?.needs_text && (
                    <div className="field">
                      <label>{rType.text_hint || 'Texto a imprimir en el listón'}</label>
                      <input className="input" maxLength={60} value={s.ribbonText} onChange={(e) => set({ ribbonText: e.target.value })} placeholder="Escribe aquí…" />
                    </div>
                  )}
                  {ribbonVisible && (
                    <>
                      <div className="field">
                        <label>Color del listón</label>
                        <div className="dots">
                          {ribbonColors.map((c) => (
                            <button key={c.id} title={c.name} aria-label={c.name} className={`dot ${s.ribbonColorId === c.id ? 'on' : ''}`} style={{ background: c.hex }} onClick={() => set({ ribbonColorId: c.id })} />
                          ))}
                        </div>
                      </div>
                      <div className="ribbon-ref" style={{ background: rColor?.hex, color: '#111' }}>
                        <span style={{ mixBlendMode: 'difference', color: '#fff' }}>{ribbonText || 'Vista de referencia del listón'}</span>
                      </div>
                    </>
                  )}
                </>
              )}

              {s.step === 4 && (
                <>
                  <h3>Agrega una frase especial</h3>
                  <div className="field">
                    <label>Frases sugeridas</label>
                    <div className="phrases">
                      {phrases.map((p) => (
                        <button key={p.id} className={`phrase ${phraseOn(p.text) ? 'on' : ''}`} onClick={() => set({ message: p.text })}>{p.text}</button>
                      ))}
                    </div>
                  </div>
                  <div className="field">
                    <label>Tu dedicatoria (puedes editarla)</label>
                    <textarea className="textarea" maxLength={300} value={s.message} onChange={(e) => set({ message: e.target.value })} placeholder="Escribe tu mensaje…" />
                  </div>
                  <div className="two">
                    <div className="field"><label>De</label><input className="input" value={s.from} onChange={(e) => set({ from: e.target.value })} /></div>
                    <div className="field"><label>Para</label><input className="input" value={s.to} onChange={(e) => set({ to: e.target.value })} /></div>
                  </div>
                  <div className="field">
                    <label>Tarjeta</label>
                    <div className="phrases">
                      {cards.map((c) => (
                        <button key={c.id} className={`phrase ${s.cardId === c.id ? 'on' : ''}`} onClick={() => set({ cardId: c.id })}>
                          {c.name} {Number(c.price) > 0 ? `· + ${money(c.price)}` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={`dedic ${card?.style || ''}`}>
                    {s.to && <div className="s" style={{ marginBottom: 8 }}>Para {s.to}</div>}
                    <div className="m">{s.message || 'Aquí se verá tu dedicatoria'}</div>
                    {s.from && <div className="s">— {s.from}</div>}
                  </div>
                </>
              )}

              {s.step === 5 && (
                <>
                  <h3>Así se verá tu creación</h3>
                  <p className="lead">Revisa tu diseño y el resumen. Puedes volver a cualquier paso para cambiarlo.</p>
                  <div className="preview-box" style={{ marginTop: 16 }}>
                    <BouquetPreview stems={stemList} wrapHex={wrap?.paper_hex} ribbon={ribbonVisible ? { hex: rColor?.hex, text: ribbonText } : null} />
                  </div>
                  <p className="note">{settings.preview_disclaimer}</p>

                  <div className="quote">
                    <h4>Resumen y cotización</h4>
                    <div className="qsum">
                      <div>Flores: <b>{quote.stemCount}</b> tallos · Colores: <b>{chosenColors.map((c) => c.name).join(', ') || 'Naturales'}</b></div>
                      <div>Envoltura: <b>{wrap?.name || '—'}</b> · Listón: <b>{rType?.name || '—'}{ribbonText ? ` ("${ribbonText}")` : ''}</b></div>
                      {s.message && <div>Dedicatoria: <b>“{s.message}”</b> {s.from && `De ${s.from}`} {s.to && `Para ${s.to}`}</div>}
                    </div>
                    <div style={{ marginTop: 12 }}>
                      {quote.lines.map((l, i) => (
                        <div className="qline" key={i}><div>{l.label}<small>{l.detail}</small></div><div>{money(l.amount)}</div></div>
                      ))}
                    </div>
                    <div className="qtotal"><span>Total estimado</span><span>{money(total)}</span></div>
                    {settings.deposit_percent > 0 && (
                      <div className="qsum">Anticipo para confirmar ({settings.deposit_percent}%): <b>{money((total * settings.deposit_percent) / 100)}</b></div>
                    )}
                    <p className="note">{settings.price_disclaimer}</p>
                  </div>

                  <div className="two">
                    <div className="field"><label>Tu nombre</label><input className="input" value={s.name} onChange={(e) => set({ name: e.target.value })} /></div>
                    <div className="field"><label>Fecha de entrega (mín. {settings.min_days} días)</label><input type="date" className="input" min={minDate} value={s.date} onChange={(e) => set({ date: e.target.value })} /></div>
                  </div>
                  {err && <div className="warn">{err}</div>}
                  <div className="nav-steps">
                    <button className="btn ghost" onClick={reset}>Reiniciar diseño</button>
                    <button className="btn solid" disabled={busy || quote.stemCount === 0} onClick={request}>{busy ? 'Abriendo…' : 'Solicitar mi ramo'}</button>
                  </div>
                </>
              )}

              {s.step < 5 && (
                <div className="nav-steps">
                  <button className="btn ghost" disabled={s.step === 0} onClick={() => set({ step: s.step - 1 })}>Atrás</button>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn ghost" onClick={reset}>Reiniciar</button>
                    <button className="btn" disabled={!canNext} onClick={() => set({ step: s.step + 1 })}>
                      {s.step === 4 ? 'Ver mi creación' : 'Continuar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Vista previa en vivo */}
          <aside className="preview">
            <div className="eyebrow">Así se verá tu creación</div>
            <div className="preview-box">
              <BouquetPreview stems={stemList} wrapHex={wrap?.paper_hex} ribbon={ribbonVisible ? { hex: rColor?.hex, text: ribbonText } : null} />
            </div>
            <p className="note">{settings.preview_disclaimer}</p>
            <div className="quote">
              <div className="qtotal" style={{ paddingTop: 0 }}><span>Total estimado</span><span>{money(total)}</span></div>
              <div className="qsum">{quote.stemCount} tallos · {wrap?.name || 'Sin envoltura'}</div>
              <p className="note">{settings.price_disclaimer}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
