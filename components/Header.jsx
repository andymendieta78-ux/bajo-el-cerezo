'use client';
import { useState } from 'react';

export default function Header({ settings }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="header">
      <div className="wrap">
        <a href="/" className="brand" aria-label={settings.business_name}>
          {settings.logo_url && <img src={settings.logo_url} alt="" />}
          <span>{settings.business_name || 'BAJO EL CEREZO'}</span>
        </a>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Menú">☰</button>
        <nav className={`nav ${open ? 'open' : ''}`}>
          <a href="/#catalogo" onClick={close}>Catálogo</a>
          <a href="/#crea-tu-ramo" onClick={close}>Crea tu ramo</a>
          <a href="/#informacion" onClick={close}>Información</a>
        </nav>
      </div>
    </header>
  );
}
