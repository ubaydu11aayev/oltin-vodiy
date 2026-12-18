// content.mjs → dist/index.html (oʻzbekcha) va dist/ru/index.html (ruscha). Kutubxona kerak emas.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { clinic, doctors, services, complaints, prep, text } from './content.mjs';

const release = process.argv.includes('--release');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const root = new URL('./', import.meta.url);

const missing = [];
for (const key of ['phone', 'telegram', 'mapUrl', 'license', 'siteUrl']) if (!clinic[key]) missing.push(key);
for (const key of ['address', 'hours']) for (const l of ['uz', 'ru']) if (!clinic[key][l]) missing.push(`${key}.${l}`);
if (!doctors.length) missing.push('doctors');
const ids = new Set(services.map((s) => s.id));
const broken = complaints.filter((c) => !ids.has(c.to));
if (broken.length) {
  console.error('Mavjud boʻlmagan yoʻnalishga bogʻlangan shikoyatlar:', broken.map((c) => `${c.uz} → ${c.to}`).join(', '));
  process.exit(1);
}
if (release && missing.length) {
  console.error('Eʼlon qilishdan oldin content.mjs da toʻldiring:', missing.join(', '));
  process.exit(1);
}

// Adras: har bir "ip" naqshni biroz siljigan holda takrorlaydi, shu sabab chetlari titilgan koʻrinadi.
function ikat() {
  const W = 480, H = 720, T = 4, EXTRA = 80;
  const C = { n: '#1F2A6B', s: '#F5B81C', f: '#0E8F86', a: '#D4315A', w: '#FFFFFF' };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Markazlar shaxmat tartibida; har nuqta eng yaqin markazga tegishli, shunda chok chiqmaydi.
  const color = (x, y) => {
    let best = Infinity, px = 0, py = 0;
    for (let c = -1; c <= 3; c++) {
      const dx = x - (c * 160 + 80), oy = y - 360 + (c % 2 ? 0 : 150) + 6000;
      const dy = ((oy + 150) % 300) - 150;
      const r = Math.abs(dx) / 84 + (Math.abs(dy) / 150) ** 1.15;
      if (r < best) { best = r; px = dx; py = dy; }
    }
    if ((Math.abs(px) < 12 && Math.abs(py) < 36) || (Math.abs(px) < 33 && Math.abs(py) < 13)) return 'w';
    const tooth = best + 0.05 * Math.sin(py / 7);
    if (best < 0.52) return 'a';
    if (best < 0.64) return 's';
    if (tooth < 0.78) return 'n';
    if (tooth < 0.88) return 'w';
    if (tooth < 1.02) return 'f';
    return tooth < 1.1 ? 's' : 'n';
  };
  let out = '', bundle = 0;
  for (let i = 0; i * T < W; i++) {
    if (i % 2 === 0) bundle = (rnd() - 0.5) * 12;
    const j = bundle + (rnd() - 0.5) * 7;
    const x = i * T, runs = {};
    let from = -EXTRA, cur = color(x + T / 2, from + j);
    for (let y = -EXTRA; y <= H + EXTRA; y += 2) {
      const c = y === H + EXTRA ? null : color(x + T / 2, y + j);
      if (c !== cur) {
        runs[cur] = (runs[cur] || '') + `M${x} ${from}h${T}V${y}h-${T}z`;
        from = y; cur = c;
      }
    }
    out += `<g style="--o:${Math.round((rnd() - 0.5) * 150)}px">${Object.entries(runs).map(([k, d]) => `<path fill="${C[k]}" d="${d}"/>`).join('')}</g>`;
  }
  return `<svg class="ikat" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" shape-rendering="crispEdges">${out}</svg>`;
}
const ikatSvg = ikat();

const mark = '<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><path fill="#1F2A6B" d="M20 0 40 20 20 40 0 20z"/><path fill="#F5B81C" d="M20 6 34 20 20 34 6 20z"/><path fill="#1F2A6B" d="M17.5 12h5v5.500h5.500v5h-5.500v5.500h-5v-5.500H12v-5h5.500z"/></svg>';

function page(l) {
  const t = text[l], base = l === 'uz' ? '' : '../';
  const todo = `<span class="todo">${esc(t.todo)}</span>`;
  const tel = clinic.phone && clinic.phone.replace(/[^\d+]/g, '');
  const uzHref = l === 'uz' ? './index.html' : '../index.html';
  const ruHref = l === 'uz' ? 'ru/index.html' : './index.html';
  const url = clinic.siteUrl && clinic.siteUrl.replace(/\/$/, '');
  const heroName = l === 'uz' ? `${clinic.name.uz} ${t.kind}` : `${t.kind[0].toUpperCase()}${t.kind.slice(1)} ${clinic.name.ru}`;

  const rows = [
    [t.c.phone, tel ? `<a href="tel:${tel}">${esc(clinic.phone)}</a>` : null],
    [t.c.address, clinic.address[l] ? esc(clinic.address[l]) + (clinic.mapUrl ? `<br><a href="${esc(clinic.mapUrl)}">${esc(t.c.map)}</a>` : '') : null],
    [t.c.hours, clinic.hours[l] && esc(clinic.hours[l])],
    [t.c.telegram, clinic.telegram && `<a href="https://t.me/${esc(clinic.telegram)}">@${esc(clinic.telegram)}</a>`],
    [t.c.license, clinic.license && esc(clinic.license)],
  ];
  const data = JSON.stringify({
    t: t.js, start: t.start, bookTo: t.bookTo, tel, telegram: clinic.telegram,
    labels: t.f, services: Object.fromEntries(services.map((s) => [s.id, s[l]])),
  }).replace(/</g, '\\u003c');
  const ld = url && JSON.stringify({ '@context': 'https://schema.org', '@type': 'MedicalClinic', name: clinic.name[l], url, telephone: tel, address: clinic.address[l] }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
${release ? '' : '<meta name="robots" content="noindex">'}
${url ? `<link rel="canonical" href="${url}/${l === 'uz' ? '' : 'ru/'}">
<link rel="alternate" hreflang="uz" href="${url}/">
<link rel="alternate" hreflang="ru" href="${url}/ru/">
<script type="application/ld+json">${ld}</script>` : ''}
<meta name="theme-color" content="#1F2A6B">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}style.css">
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top">
  <a class="brand" href="#main">${mark}<span>${esc(clinic.name[l])}</span></a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">${esc(t.menu)}</button>
  <nav id="nav" aria-label="${esc(t.menu)}">${t.navs.map(([h, n]) => `<a href="#${h}">${esc(n)}</a>`).join('')}</nav>
  <div class="langs"><a href="${uzHref}" lang="uz" hreflang="uz"${l === 'uz' ? ' aria-current="true"' : ''}>Oʻzbekcha</a><a href="${ruHref}" lang="ru" hreflang="ru"${l === 'ru' ? ' aria-current="true"' : ''}>Русский</a></div>
</header>
<main id="main" tabindex="-1">
<section class="hero">
  <div class="hero-text">
    <p class="hero-name">${esc(heroName)}</p>
    <h1>${esc(t.h1)}</h1>
    <p class="lead">${esc(t.lead)}</p>
    <div class="actions"><a class="btn" href="#yozilish">${esc(t.book)}</a>${tel ? `<a class="btn btn-line" href="tel:${tel}">${esc(t.call)}</a>` : `<a class="btn btn-line" href="#shifokor-tanlash">${esc(t.find)}</a>`}</div>
  </div>
  <div class="hero-cloth">${ikatSvg}</div>
</section>

<section class="finder" id="shifokor-tanlash"><div class="wrap finder-grid">
  <div>
    <h2>${esc(t.findH)}</h2><p>${esc(t.findP)}</p>
    <div class="complaints" role="group" aria-label="${esc(t.findH)}">${complaints.map((c) => `<button type="button" data-to="${c.to}" aria-pressed="false">${esc(c[l])}</button>`).join('')}</div>
  </div>
  <div class="answer" aria-live="polite" data-answer><p>${esc(t.findEmpty)}</p></div>
  <p class="note">${esc(t.note)}</p>
</div></section>
<aside class="urgent"><div class="wrap"><p>${esc(t.emergency)}</p><a class="btn btn-light" href="tel:103">${esc(t.call103)}</a></div></aside>

<section class="wrap block" id="yonalishlar">
  <h2>${esc(t.servH)}</h2>
  <ul class="services">${services.map((s) => `<li><h3><a href="#yozilish" data-book="${s.id}">${esc(s[l][0])}</a></h3><p>${esc(s[l][1])}</p></li>`).join('')}</ul>
</section>

<section class="wrap block" id="shifokorlar">
  <h2>${esc(t.docH)}</h2>
  ${doctors.length ? `<ul class="doctors">${doctors.map((d) => `<li>${d.photo ? `<img src="${base}photos/${esc(d.photo)}" alt="" width="320" height="400" loading="lazy">` : ''}<h3>${esc(d.name)}</h3><p class="role">${esc(d.role[l])}</p>${d.about ? `<p>${esc(d.about[l])}</p>` : ''}</li>`).join('')}</ul>` : `<p class="todo">${esc(t.docEmpty)}</p>`}
</section>

<section class="prep" id="tayyorgarlik"><div class="wrap prep-grid">
  <h2>${esc(t.prepH)}</h2>
  <div>${prep.map((p) => `<details><summary>${esc(p[l][0])}</summary><p>${esc(p[l][1])}</p></details>`).join('')}</div>
</div></section>

<section class="wrap block book" id="yozilish">
  <div><h2>${esc(t.bookH)}</h2><p>${esc(t.bookP)}</p><p>${esc(t.f.privacy)}</p></div>
  <form novalidate data-form>
    <div class="field wide"><label for="name">${esc(t.f.name)}</label><input id="name" name="name" autocomplete="name" maxlength="80" aria-describedby="name-e"><p class="err" id="name-e"></p></div>
    <div class="field wide"><label for="phone">${esc(t.f.phone)}</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="+998" aria-describedby="phone-e"><p class="err" id="phone-e"></p></div>
    <div class="field wide"><label for="service">${esc(t.f.service)}</label><select id="service" name="service" aria-describedby="service-e"><option value="">${esc(t.f.choose)}</option>${services.map((s) => `<option value="${s.id}">${esc(s[l][0])}</option>`).join('')}</select><p class="err" id="service-e"></p></div>
    <div class="field"><label for="date">${esc(t.f.date)}</label><input id="date" name="date" type="date" aria-describedby="date-e"><p class="err" id="date-e"></p></div>
    <div class="field"><label for="time">${esc(t.f.time)}</label><select id="time" name="time">${t.f.times.map((x) => `<option>${esc(x)}</option>`).join('')}</select></div>
    <div class="wide"><button class="btn" type="submit">${esc(t.f.submit)}</button></div>
    <div class="wide result" data-result tabindex="-1" hidden></div>
  </form>
</section>
</main>
<footer id="aloqa"><div class="wrap">
  <h2>${esc(t.contactH)}</h2>
  <dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v || todo}</dd></div>`).join('')}</dl>
  <p class="foot">${esc(clinic.name[l])}. ${esc(t.foot)}</p>
</div></footer>
<script type="application/json" id="data">${data}</script>
<script src="${base}app.js" defer></script>
</body>
</html>
`;
}

const dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true });
mkdirSync(new URL('ru/', dist), { recursive: true });
cpSync(new URL('src/', root), dist, { recursive: true });
writeFileSync(new URL('index.html', dist), page('uz'));
writeFileSync(new URL('ru/index.html', dist), page('ru'));
writeFileSync(new URL('favicon.svg', dist), mark.replace('<svg class="mark"', '<svg xmlns="http://www.w3.org/2000/svg"').replace(' aria-hidden="true"', ''));
console.log('Tayyor: dist/index.html, dist/ru/index.html');
if (missing.length) console.log('Hali kiritilmagan:', missing.join(', '));
