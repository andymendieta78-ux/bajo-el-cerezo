'use client';
import { useMemo, useState } from 'react';
import { Photo } from './ui';
import { money, buildProductMessage, whatsappUrl } from '@/lib/logic.mjs';

export default function Catalog({ products, categories, settings, initialCategory = 'all' }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(initialCategory);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== 'all' && p.category_id !== cat) return false;
      if (!term) return true;
      return `${p.name} ${p.description || ''} ${p.size || ''}`.toLowerCase().includes(term);
    });
  }, [products, q, cat]);

  const catName = (id) => categories.find((c) => c.id === id)?.name;

  return (
    <div>
      <div className="toolbar">
        <input className="input" placeholder="Buscar arreglos…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
        <div className="chips">
          <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>Todo</button>
          {categories.map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.name}</button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="empty">No encontramos arreglos con ese criterio.</p>
      ) : (
        <div className="grid">
          {list.map((p) => (
            <article className="card fade" key={p.id}>
              <div className="ph">
                <Photo src={p.image_url} alt={p.name} label={p.name} />
                {p.featured && <span className="tag">Destacado</span>}
                {!p.available && <span className="tag off">Agotado</span>}
              </div>
              <div className="body">
                <div className="meta">{catName(p.category_id)}</div>
                <h3>{p.name}</h3>
                {p.size && <div className="meta">{p.size}</div>}
                <p className="desc">{p.description}</p>
                <div className="price">{money(p.price)}</div>
                <div className="row">
                  <a
                    className={`btn small solid ${!p.available ? 'ghost' : ''}`}
                    href={whatsappUrl(settings.whatsapp, buildProductMessage(p, settings))}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!p.available}
                  >
                    {p.available ? 'Solicitar' : 'Consultar'}
                  </a>
                  {p.customizable && <a className="btn small" href="/#crea-tu-ramo">Personalizar</a>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
