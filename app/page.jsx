import Header from '@/components/Header';
import Catalog from '@/components/Catalog';
import Configurator from '@/components/Configurator';
import BouquetPreview from '@/components/BouquetPreview';
import { Photo, WhatsAppIcon } from '@/components/ui';
import { loadSiteData } from '@/lib/supabase/server';
import { money, whatsappUrl } from '@/lib/logic.mjs';

export const dynamic = 'force-dynamic'; // los cambios del panel se ven de inmediato

const DEMO_STEMS = [
  ...Array(5).fill({ kind: 'rose', color: '#b8213a' }),
  ...Array(3).fill({ kind: 'rose', color: '#f0a6bd' }),
  ...Array(3).fill({ kind: 'tulip', color: '#f5f1ea' }),
  ...Array(2).fill({ kind: 'alstroemeria', color: '#d98cc4' }),
];

export default async function Home() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <main className="login">
        <div className="panel">
          <h3>Falta conectar Supabase</h3>
          <p className="lead">Copia <code>.env.example</code> a <code>.env.local</code> y completa tus claves. Los pasos están en el README.</p>
        </div>
      </main>
    );
  }

  const d = await loadSiteData();
  const s = d.settings;
  const featured = d.products.filter((p) => p.featured && p.available).slice(0, 4);
  const wa = whatsappUrl(s.whatsapp, 'Hola, me gustaría información sobre sus arreglos florales.');

  return (
    <>
      <Header settings={s} />
      <main>
        {d.errors.length > 0 && (
          <div className="wrap"><div className="warn">No se pudo cargar parte del contenido. ¿Ejecutaste el archivo schema.sql en Supabase? ({d.errors[0]})</div></div>
        )}

        <section className="hero">
          {s.hero_image_url ? (
            <div className="hero-bg"><img src={s.hero_image_url} alt="" /></div>
          ) : (
            <div className="hero-art"><BouquetPreview stems={DEMO_STEMS} wrapHex="#e8d9ef" ribbon={{ hex: '#d9c7a3', text: '' }} label={false} /></div>
          )}
          <div className="wrap">
            <div className="hero-inner">
              <div className="eyebrow">{s.business_name}</div>
              <h1>{s.hero_title}</h1>
              <p className="lead">{s.hero_subtitle}</p>
              <a className="btn solid" href="#catalogo">{s.hero_button || 'Descubrir colección'}</a>
              <a className="btn" href="#crea-tu-ramo">Crea tu propio ramo</a>
            </div>
          </div>
        </section>

        {featured.length > 0 && (
          <section className="section">
            <div className="wrap">
              <div className="eyebrow">Selección</div>
              <h2 className="title">{s.featured_title}</h2>
              <hr className="rule" />
              <div className="grid" style={{ marginTop: 36 }}>
                {featured.map((p) => (
                  <a className="card" href="#catalogo" key={p.id}>
                    <div className="ph"><Photo src={p.image_url} alt={p.name} label={p.name} /></div>
                    <div className="body"><h3>{p.name}</h3><div className="price">{money(p.price)}</div></div>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        {d.categories.length > 0 && (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="wrap">
              <div className="eyebrow">Categorías</div>
              <h2 className="title">{s.categories_title}</h2>
              <div className="cat-grid">
                {d.categories.map((c) => (
                  <a className="cat" href="#catalogo" key={c.id}>
                    {c.image_url && <img src={c.image_url} alt="" />}
                    <span>{c.name}</span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="catalogo" className="section">
          <div className="wrap">
            <div className="eyebrow">Colección</div>
            <h2 className="title">{s.catalog_title}</h2>
            <hr className="rule" />
            <Catalog products={d.products} categories={d.categories} settings={s} />
          </div>
        </section>

        <Configurator data={d} />

        <section id="informacion" className="section">
          <div className="wrap">
            <div className="eyebrow">Información</div>
            <h2 className="title">{s.business_name}</h2>
            <hr className="rule" />
            <p className="lead">{s.about}</p>
            <div className="info">
              <div>
                <h4>Ubicación</h4>
                <p>{s.address}</p>
                <p>{s.hours}</p>
                {s.map_url && <a className="btn small" href={s.map_url} target="_blank" rel="noopener noreferrer">Ver en el mapa</a>}
              </div>
              <div>
                <h4>Contacto</h4>
                {s.phone && <p>Tel. {s.phone}</p>}
                {s.email && <p>{s.email}</p>}
                <a className="btn small solid" href={wa} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
              </div>
              <div>
                <h4>Políticas de compra</h4>
                <ul>
                  {String(s.policies || '').split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">© {new Date().getFullYear()} {s.business_name}</footer>
      <a className="wa-float" href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WhatsAppIcon /></a>
    </>
  );
}
