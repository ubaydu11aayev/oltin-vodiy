'use client';

import { useEffect, useRef, useState } from 'react';
import { clinic, text, type Locale } from '../../../packages/i18n/src/content';

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
      <path fill="#124E8C" d="M20 0 40 20 20 40 0 20z" />
      <path fill="#8FD6D1" d="M20 6 34 20 20 34 6 20z" />
      <path fill="#124E8C" d="M17.5 12h5v5.5h5.5v5h-5.5v5.5h-5v-5.5H12v-5h5.5z" />
    </svg>
  );
}

export function Header({ locale }: { locale: Locale }) {
  const t = text[locale];
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className={open ? 'top open' : 'top'}>
      <a className="brand" href="#main"><Mark /><span>{clinic.name[locale]}</span></a>
      <button ref={button} className="menu-btn" type="button" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{t.menu}</button>
      <nav id="nav" aria-label={t.menu} onClick={() => setOpen(false)}>
        {t.navs.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>
      <div className="langs">
        <a href="/" lang="uz" hrefLang="uz" aria-current={locale === 'uz' ? 'true' : undefined}>Oʻzbekcha</a>
        <a href="/ru" lang="ru" hrefLang="ru" aria-current={locale === 'ru' ? 'true' : undefined}>Русский</a>
      </div>
    </header>
  );
}
