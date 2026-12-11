// Lógica pura (sin React ni Supabase) para poder probarla con `npm test`.

export const money = (n) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n) || 0);

/** Lista de colores hex de una opción de color ("#a" o "#a,#b,#c"). */
export const hexList = (hex) =>
  String(hex || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Calcula el desglose y total del ramo.
 * sel = { stems: {flowerId: qty}, wrapId, ribbonTypeId, cardId }
 * data = { flowers, wraps, ribbonTypes, cards }
 */
export function computeQuote(sel, data) {
  const lines = [];
  let total = 0;

  for (const f of data.flowers || []) {
    const qty = Number(sel.stems?.[f.id] || 0);
    if (qty > 0) {
      const amount = qty * Number(f.price);
      lines.push({ kind: 'flor', label: `${qty} × ${f.name}`, detail: `${money(f.price)} por tallo`, amount });
      total += amount;
    }
  }
  const wrap = (data.wraps || []).find((w) => w.id === sel.wrapId);
  if (wrap) {
    lines.push({ kind: 'envoltura', label: wrap.name, detail: 'Envoltura', amount: Number(wrap.price) });
    total += Number(wrap.price);
  }
  const rt = (data.ribbonTypes || []).find((r) => r.id === sel.ribbonTypeId);
  if (rt && Number(rt.price) > 0) {
    lines.push({ kind: 'listón', label: rt.name, detail: 'Listón', amount: Number(rt.price) });
    total += Number(rt.price);
  }
  const card = (data.cards || []).find((c) => c.id === sel.cardId);
  if (card && Number(card.price) > 0) {
    lines.push({ kind: 'tarjeta', label: card.name, detail: 'Tarjeta', amount: Number(card.price) });
    total += Number(card.price);
  }
  const stemCount = Object.values(sel.stems || {}).reduce((a, b) => a + Number(b || 0), 0);
  return { lines, total, stemCount };
}

/** Asigna a cada tallo un color según los colores elegidos por el cliente. */
export function assignStemColors(flowerList, chosenColorHexes, paletteFallback = []) {
  // flowerList: [{id, kind, base_color, qty}]
  const palette = [];
  for (const h of chosenColorHexes || []) palette.push(...hexList(h));
  const out = [];
  let i = 0;
  for (const f of flowerList) {
    for (let k = 0; k < f.qty; k++) {
      let color = f.base_color;
      if (palette.length) color = palette[i % palette.length];
      else if (paletteFallback.length) color = f.base_color;
      out.push({ flowerId: f.id, kind: f.kind, color });
      i++;
    }
  }
  return out;
}

/** Mensaje de WhatsApp ordenado y fácil de interpretar. */
export function buildWhatsAppMessage({ customer, sel, data, quote, colors, texts, previewUrl, settings }) {
  const wrap = (data.wraps || []).find((w) => w.id === sel.wrapId);
  const rt = (data.ribbonTypes || []).find((r) => r.id === sel.ribbonTypeId);
  const rc = (data.ribbonColors || []).find((c) => c.id === sel.ribbonColorId);
  const card = (data.cards || []).find((c) => c.id === sel.cardId);
  const L = [];
  L.push(`*PEDIDO - ${settings?.business_name || 'BAJO EL CEREZO'}*`);
  L.push('');
  L.push(`*Cliente:* ${customer.name || '(sin nombre)'}`);
  if (customer.date) L.push(`*Fecha deseada de entrega:* ${customer.date}`);
  L.push('');
  L.push('*RAMO PERSONALIZADO*');
  L.push(`*Cantidad de flores:* ${quote.stemCount}`);
  for (const l of quote.lines.filter((x) => x.kind === 'flor')) {
    L.push(`  • ${l.label} (${money(l.amount)})`);
  }
  L.push(`*Colores:* ${colors.length ? colors.map((c) => c.name).join(', ') : 'Sin preferencia'}`);
  L.push(`*Envoltura:* ${wrap ? wrap.name : 'Sin especificar'}`);
  L.push(
    `*Listón:* ${rt ? rt.name : 'Sin listón personalizado'}${rc && rt && Number(rt.price) > 0 ? ` (${rc.name})` : ''}`
  );
  if (texts.ribbonText) L.push(`*Texto del listón:* "${texts.ribbonText}"`);
  if (card) L.push(`*Tarjeta:* ${card.name}`);
  if (texts.message) {
    L.push(`*Dedicatoria:* "${texts.message}"`);
    if (texts.from) L.push(`*De:* ${texts.from}`);
    if (texts.to) L.push(`*Para:* ${texts.to}`);
  }
  L.push('');
  L.push('*DESGLOSE*');
  for (const l of quote.lines) L.push(`  • ${l.label}: ${money(l.amount)}`);
  L.push(`*TOTAL ESTIMADO: ${money(quote.total)}*`);
  if (settings?.deposit_percent) {
    L.push(`Anticipo (${settings.deposit_percent}%): ${money((quote.total * settings.deposit_percent) / 100)}`);
  }
  if (previewUrl) {
    L.push('');
    L.push(`*Vista previa:* ${previewUrl}`);
  }
  L.push('');
  L.push(settings?.price_disclaimer || 'El precio final puede variar según disponibilidad.');
  return L.join('\n');
}

export function buildProductMessage(product, settings, customerName) {
  const L = [
    `*SOLICITUD - ${settings?.business_name || 'BAJO EL CEREZO'}*`,
    '',
    customerName ? `*Cliente:* ${customerName}` : null,
    `*Producto:* ${product.name}`,
    product.size ? `*Presentación:* ${product.size}` : null,
    `*Precio:* ${money(product.price)}`,
    '',
    'Me gustaría solicitar este arreglo. ¿Me confirmas disponibilidad?',
  ].filter((x) => x !== null);
  return L.join('\n');
}

export function whatsappUrl(number, text) {
  const digits = String(number || '').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Fecha mínima de pedido (hoy + min_days) en formato YYYY-MM-DD. */
export function minOrderDate(minDays, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + Number(minDays || 0));
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
