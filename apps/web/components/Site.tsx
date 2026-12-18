import type { ReactNode } from 'react';
import { clinic, doctors, prep, text, type Locale } from '../../../packages/i18n/src/content';
import { BookingForm, BookingProvider, Finder, ServiceLink, type ServiceView } from './Booking';
import { Header } from './Header';
import { ClinicScene } from './ClinicScene';
import { ServiceIcon } from './ServiceIcon';

export function Site({ locale, services }: { locale: Locale; services: ServiceView[] }) {
  const t = text[locale];
  const tel = clinic.phone?.replace(/[^\d+]/g, '');
  const heroName = locale === 'uz' ? `${clinic.name.uz} ${t.kind}` : `Клиника ${clinic.name.ru}`;
  const rows: [string, ReactNode][] = [
    [t.c.phone, tel && <a href={`tel:${tel}`}>{clinic.phone}</a>],
    [t.c.address, clinic.address[locale] && <>{clinic.address[locale]}{clinic.mapUrl && <><br /><a href={clinic.mapUrl}>{t.c.map}</a></>}</>],
    [t.c.hours, clinic.hours[locale]],
    [t.c.telegram, clinic.telegram && <a href={`https://t.me/${clinic.telegram}`}>@{clinic.telegram}</a>],
    [t.c.license, clinic.license],
  ];

  return (
    <BookingProvider locale={locale} services={services}>
      <a className="skip" href="#main">{t.skip}</a>
      <Header locale={locale} />
      <main id="main" tabIndex={-1}>
        <section className="hero">
          <div className="hero-text">
            <p className="hero-name">{heroName}</p>
            <h1>{t.h1}</h1>
            <p className="lead">{t.lead}</p>
            <div className="actions">
              <a className="btn" href="#yozilish">{t.book}</a>
              {tel ? <a className="btn btn-line" href={`tel:${tel}`}>{t.call}</a> : <a className="btn btn-line" href="#shifokor-tanlash">{t.find}</a>}
            </div>
          </div>
          <div className="hero-scene"><ClinicScene label={t.sceneAlt} /></div>
        </section>

        <section className="finder" id="shifokor-tanlash"><Finder /></section>
        <aside className="urgent"><div className="wrap"><p>{t.emergency}</p><a className="btn btn-light" href="tel:103">{t.call103}</a></div></aside>

        <section className="wrap block" id="yonalishlar">
          <h2>{t.servH}</h2>
          <ul className="services">
            {services.map((s) => (
              <li key={s.code}>
                <ServiceIcon code={s.code} />
                <div><h3><ServiceLink code={s.code}>{s.name}</ServiceLink></h3><p>{s.about}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="wrap block" id="qanday">
          <h2>{t.stepsH}</h2>
          <ol className="steps">{t.steps.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ol>
        </section>

        <section className="wrap block" id="shifokorlar">
          <h2>{t.docH}</h2>
          {doctors.length ? (
            <ul className="doctors">
              {doctors.map((d) => <li key={d.name}><h3>{d.name}</h3><p className="role">{d.role[locale]}</p>{d.about && <p>{d.about[locale]}</p>}</li>)}
            </ul>
          ) : <p className="todo">{t.docEmpty}</p>}
        </section>

        <section className="prep" id="tayyorgarlik">
          <div className="wrap prep-grid">
            <h2>{t.prepH}</h2>
            <div>{prep.map((p) => <details key={p.uz[0]}><summary>{p[locale][0]}</summary><p>{p[locale][1]}</p></details>)}</div>
          </div>
        </section>

        <section className="wrap block book" id="yozilish">
          <div><h2>{t.bookH}</h2><p>{t.bookP}</p><p>{t.f.privacy}</p></div>
          <BookingForm phone={clinic.phone} telegram={clinic.telegram} />
        </section>
      </main>
      <footer id="aloqa">
        <div className="wrap">
          <h2>{t.contactH}</h2>
          <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <span className="todo">{t.todo}</span>}</dd></div>)}</dl>
          <p className="foot">{clinic.name[locale]}. {t.foot}</p>
        </div>
      </footer>
    </BookingProvider>
  );
}
