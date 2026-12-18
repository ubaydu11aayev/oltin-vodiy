'use client';

import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { complaints, text, type Locale } from '../../../packages/i18n/src/content';
import { buildRequest, formatPhone, todayLocal } from './request';

export type ServiceView = { code: string; name: string; about: string };
type Ctx = { locale: Locale; services: ServiceView[]; service: string; pick: (code: string) => void; picks: number };
const BookingContext = createContext<Ctx | null>(null);
const useBooking = () => {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('BookingProvider kerak');
  return ctx;
};

export function BookingProvider({ locale, services, children }: { locale: Locale; services: ServiceView[]; children: ReactNode }) {
  const [state, setState] = useState({ service: '', picks: 0 });
  const pick = (service: string) => setState((s) => ({ service, picks: s.picks + 1 }));
  return <BookingContext value={{ locale, services, ...state, pick }}>{children}</BookingContext>;
}

export function ServiceLink({ code, children, className }: { code: string; children: ReactNode; className?: string }) {
  const { pick } = useBooking();
  return <a className={className} href="#yozilish" onClick={() => pick(code)}>{children}</a>;
}

export function Finder() {
  const { locale, services } = useBooking();
  const t = text[locale];
  const [picked, setPicked] = useState<string | null>(null);
  const answer = useRef<HTMLDivElement>(null);
  const available = complaints.filter((c) => services.some((s) => s.code === c.to));
  const found = services.find((s) => s.code === available.find((c) => c.uz === picked)?.to);

  useEffect(() => {
    const box = answer.current;
    if (picked && box && box.getBoundingClientRect().bottom > innerHeight) box.scrollIntoView({ block: 'nearest' });
  }, [picked]);

  return (
    <div className="wrap finder-grid">
      <div>
        <h2>{t.findH}</h2>
        <p>{t.findP}</p>
        <div className="complaints" role="group" aria-label={t.findH}>
          {available.map((c) => (
            <button key={c.uz} type="button" aria-pressed={picked === c.uz} onClick={() => setPicked(c.uz)}>{c[locale]}</button>
          ))}
        </div>
      </div>
      <div className="answer" aria-live="polite" ref={answer}>
        {found ? (
          <>
            <p>{t.start}</p>
            <p className="answer-name">{found.name}</p>
            <p>{found.about}</p>
            <ServiceLink className="btn" code={found.code}>{t.bookTo}</ServiceLink>
          </>
        ) : <p>{t.findEmpty}</p>}
      </div>
      <p className="note">{t.note}</p>
    </div>
  );
}

type FieldKey = 'name' | 'phone' | 'service' | 'date';
type Errors = Partial<Record<FieldKey, string>>;

export function BookingForm({ phone, telegram }: { phone: string | null; telegram: string | null }) {
  const { locale, services, service, pick, picks } = useBooking();
  const t = text[locale];
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const result = useRef<HTMLDivElement>(null);

  // Yoʻnalish almashsa, eski tayyor matn yaroqsiz boʻladi
  useEffect(() => {
    setMessage(null);
    setErrors((e) => ({ ...e, service: undefined }));
  }, [picks]);
  useEffect(() => { if (message) result.current?.focus(); }, [message]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const tel = formatPhone(String(data.get('phone') ?? ''));
    const date = String(data.get('date') ?? '');
    const chosen = services.find((s) => s.code === service);
    const next: Errors = {
      name: name ? undefined : t.js.eName,
      phone: tel ? undefined : t.js.ePhone,
      service: chosen ? undefined : t.js.eService,
      date: date && date >= todayLocal() ? undefined : t.js.eDate,
    };
    setErrors(next);
    setStatus('');
    const first = (Object.keys(next) as FieldKey[]).find((k) => next[k]);
    if (first || !tel || !chosen) {
      setMessage(null);
      if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    setMessage(buildRequest(locale, { name, phone: tel, service: chosen.name, date, time: String(data.get('time') ?? '') }));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message ?? '');
      setStatus(t.js.copied);
    } catch {
      setStatus(t.js.copyFail);
    }
  }

  const touched = (key: string) => {
    setMessage(null);
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const aria = (key: FieldKey) => ({ 'aria-describedby': `${key}-e`, 'aria-invalid': errors[key] ? true : undefined });
  const err = (key: FieldKey) => <p className="err" id={`${key}-e`}>{errors[key]}</p>;
  const tel = phone?.replace(/[^\d+]/g, '');

  return (
    <form noValidate onSubmit={submit} onInput={(e) => touched((e.target as HTMLInputElement).name)}>
      <div className="field wide"><label htmlFor="name">{t.f.name}</label><input id="name" name="name" autoComplete="name" maxLength={80} {...aria('name')} />{err('name')}</div>
      <div className="field wide"><label htmlFor="phone">{t.f.phone}</label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={24} placeholder="+998" {...aria('phone')} />{err('phone')}</div>
      <div className="field wide">
        <label htmlFor="service">{t.f.service}</label>
        <select id="service" name="service" value={service} onChange={(e) => pick(e.target.value)} {...aria('service')}>
          <option value="">{t.f.choose}</option>
          {services.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
        {err('service')}
      </div>
      <div className="field"><label htmlFor="date">{t.f.date}</label><input id="date" name="date" type="date" {...aria('date')} />{err('date')}</div>
      <div className="field"><label htmlFor="time">{t.f.time}</label><select id="time" name="time">{t.f.times.map((x) => <option key={x}>{x}</option>)}</select></div>
      <div className="wide"><button className="btn" type="submit">{t.f.submit}</button></div>
      {message && (
        <div className="wide result" tabIndex={-1} ref={result}>
          <h3>{t.js.ready}</h3>
          <pre>{message}</pre>
          {!telegram && !tel && <p className="todo">{t.js.noContact}</p>}
          <div className="actions">
            {telegram && <a className="btn" target="_blank" rel="noopener" href={`https://t.me/${telegram}?text=${encodeURIComponent(message)}`}>{t.js.sendTg}</a>}
            {tel && <a className="btn btn-line" href={`sms:${tel}?body=${encodeURIComponent(message)}`}>{t.js.sendSms}</a>}
            <button type="button" className="btn btn-line" onClick={copy}>{t.js.copy}</button>
          </div>
          <p role="status">{status}</p>
        </div>
      )}
    </form>
  );
}
