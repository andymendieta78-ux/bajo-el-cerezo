import Header from '@/components/Header';
import BouquetPreview from '@/components/BouquetPreview';
import { createClient, loadSiteData } from '@/lib/supabase/server';
import { money } from '@/lib/logic.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vista previa de pedido · BAJO EL CEREZO', robots: { index: false } };

// Página que se abre desde el enlace del mensaje de WhatsApp: muestra el montaje del ramo.
export default async function Pedido({ params }) {
  const sb = createClient();
  const [{ data: rows }, site] = await Promise.all([
    sb.rpc('get_order_by_code', { p_code: params.code }),
    loadSiteData(),
  ]);
  const o = rows?.[0];
  const s = site.settings;

  return (
    <>
      <Header settings={s} />
      <main className="section">
        <div className="wrap" style={{ maxWidth: 720 }}>
          {!o ? (
            <p className="empty">No encontramos ese pedido.</p>
          ) : (
            <>
              <div className="eyebrow">Así se verá tu creación</div>
              <h1 className="title">Pedido de {o.customer_name}</h1>
              <hr className="rule" />
              <div className="preview-box">
                <BouquetPreview
                  stems={o.config.render || []}
                  wrapHex={o.config.wrap?.hex}
                  ribbon={o.config.ribbon?.visible ? { hex: o.config.ribbon.hex, text: o.config.ribbon.text } : null}
                />
              </div>
              <p className="note">{s.preview_disclaimer}</p>
              <div className="quote">
                {(o.config.lines || []).map((l, i) => (
                  <div className="qline" key={i}><div>{l.label}</div><div>{money(l.amount)}</div></div>
                ))}
                <div className="qtotal"><span>Total estimado</span><span>{money(o.total)}</span></div>
                {o.config.message && <p className="qsum">Dedicatoria: “{o.config.message}”</p>}
                <p className="note">{s.price_disclaimer}</p>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
