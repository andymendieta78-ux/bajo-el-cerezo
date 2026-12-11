import assert from 'node:assert/strict';
import {
  computeQuote, assignStemColors, buildWhatsAppMessage, buildProductMessage,
  whatsappUrl, minOrderDate, hexList,
} from '../lib/logic.mjs';

const data = {
  flowers: [
    { id: 'r', name: 'Rosas', price: 25, kind: 'rose', base_color: '#b8213a' },
    { id: 'g', name: 'Gerberas', price: 22, kind: 'gerbera', base_color: '#f08a24' },
  ],
  wraps: [{ id: 'w1', name: 'Papel coreano', price: 40 }],
  ribbonTypes: [{ id: 'rt1', name: 'Listón con nombre', price: 50 }],
  ribbonColors: [{ id: 'rc1', name: 'Champagne', hex: '#d9c7a3' }],
  cards: [{ id: 'c1', name: 'Tarjeta romántica', price: 10 }],
};
const settings = { business_name: 'BAJO EL CEREZO', deposit_percent: 60, price_disclaimer: 'Precio sujeto a cambios.' };

// 1. combinar flores y calcular precio
const sel = { stems: { r: 6, g: 3 }, wrapId: 'w1', ribbonTypeId: 'rt1', ribbonColorId: 'rc1', cardId: 'c1' };
let q = computeQuote(sel, data);
assert.equal(q.stemCount, 9);
assert.equal(q.total, 6 * 25 + 3 * 22 + 40 + 50 + 10); // 316
// 2. el precio cambia al cambiar selecciones
q = computeQuote({ ...sel, stems: { r: 12, g: 0 } }, data);
assert.equal(q.total, 12 * 25 + 40 + 50 + 10);
// 3. precio por tallo editado por el admin se refleja
const data2 = { ...data, flowers: [{ ...data.flowers[0], price: 30 }, data.flowers[1]] };
assert.equal(computeQuote({ stems: { r: 2 } }, data2).total, 60);

// colores
assert.deepEqual(hexList('#a, #b,#c'), ['#a', '#b', '#c']);
const stems = assignStemColors(
  [{ id: 'r', kind: 'rose', base_color: '#000', qty: 3 }],
  ['#111', '#222,#333']
);
assert.deepEqual(stems.map((s) => s.color), ['#111', '#222', '#333']);
const noPick = assignStemColors([{ id: 'r', kind: 'rose', base_color: '#abc', qty: 2 }], []);
assert.deepEqual(noPick.map((s) => s.color), ['#abc', '#abc']);

// WhatsApp
const sel2 = { ...sel, stems: { r: 6, g: 3 } };
q = computeQuote(sel2, data);
const msg = buildWhatsAppMessage({
  customer: { name: 'Ana', date: '2026-12-20' }, sel: sel2, data, quote: q,
  colors: [{ name: 'Rojo' }, { name: 'Rosa' }],
  texts: { ribbonText: 'Ana', message: 'Para ti', from: 'Luis', to: 'Ana' },
  previewUrl: 'https://x.test/pedido/abc', settings,
});
for (const needle of ['Ana', 'Cantidad de flores:* 9', 'Rojo, Rosa', 'Papel coreano', 'Listón con nombre', 'Champagne',
  'Texto del listón:* "Ana"', 'Dedicatoria:* "Para ti"', 'TOTAL ESTIMADO', 'https://x.test/pedido/abc', 'Anticipo (60%)']) {
  assert.ok(msg.includes(needle), `falta en mensaje: ${needle}`);
}
const url = whatsappUrl('+52 1 231 000 0000', msg);
assert.ok(url.startsWith('https://wa.me/5212310000000?text='));
assert.equal(decodeURIComponent(url.split('text=')[1]), msg);

assert.ok(buildProductMessage({ name: 'Ramo', price: 500, size: 'Mediano' }, settings, 'Ana').includes('Ramo'));
assert.equal(minOrderDate(2, new Date(2026, 11, 9)), '2026-12-11');

console.log('OK: todas las pruebas de lógica pasaron');
