(() => {
  const D = JSON.parse(document.getElementById('data').textContent);
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const form = $('[data-form]');
  const result = $('[data-result]');

  // Menyu (telefon)
  const menuBtn = $('.menu-btn');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', open);
    $('.top').classList.toggle('open', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $('#nav').addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
  });

  // Yoʻnalish havolasi formada shu yoʻnalishni tanlab qoʻyadi
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-book]');
    if (!a) return;
    form.service.value = a.dataset.book;
    setError('service', '');
    stale();
  });

  // Shikoyat → shifokor
  const answer = $('[data-answer]');
  const buttons = [...document.querySelectorAll('.complaints button')];
  buttons.forEach((b) => b.addEventListener('click', () => {
    buttons.forEach((x) => x.setAttribute('aria-pressed', x === b));
    const [name, about] = D.services[b.dataset.to];
    const link = el('a', { className: 'btn', href: '#yozilish', textContent: D.bookTo });
    link.dataset.book = b.dataset.to;
    answer.replaceChildren(
      el('p', { textContent: D.start }),
      el('p', { className: 'answer-name', textContent: name }),
      el('p', { textContent: about }),
      link,
    );
    // Telefonda javob tugmalar ostida qoladi, uni koʻrinadigan joyga olib kelamiz
    const r = answer.getBoundingClientRect();
    if (r.bottom > innerHeight) answer.scrollIntoView({ block: 'nearest' });
  }));

  // Forma
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  form.date.min = today();

  function setError(key, msg) {
    $(`#${key}-e`).textContent = msg;
    if (msg) form.elements[key].setAttribute('aria-invalid', 'true');
    else form.elements[key].removeAttribute('aria-invalid');
  }
  function stale() { result.hidden = true; }
  function phone(raw) {
    let d = raw.replace(/\D/g, '');
    if (d.length === 9) d = '998' + d;
    if (!/^998\d{9}$/.test(d)) return null;
    return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  }
  form.addEventListener('input', (e) => {
    stale();
    if (e.target.hasAttribute('aria-invalid')) setError(e.target.name, '');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const tel = phone(form.phone.value);
    const date = form.date.value;
    const errs = {
      name: name ? '' : D.t.eName,
      phone: tel ? '' : D.t.ePhone,
      service: form.service.value ? '' : D.t.eService,
      date: date && date >= today() ? '' : D.t.eDate,
    };
    Object.entries(errs).forEach(([k, m]) => setError(k, m));
    const first = Object.keys(errs).find((k) => errs[k]);
    if (first) { stale(); form.elements[first].focus(); return; }

    const L = D.labels;
    const msg = [
      D.t.hello, '',
      `${L.name}: ${name}`,
      `${L.phone}: ${tel}`,
      `${L.service}: ${D.services[form.service.value][0]}`,
      `${L.date}: ${date.split('-').reverse().join('.')}`,
      `${L.time}: ${form.time.value}`,
    ].join('\n');

    const actions = el('div', { className: 'actions' });
    if (D.telegram) actions.append(el('a', { className: 'btn', target: '_blank', rel: 'noopener', href: `https://t.me/${D.telegram}?text=${encodeURIComponent(msg)}`, textContent: D.t.sendTg }));
    if (D.tel) actions.append(el('a', { className: 'btn btn-line', href: `sms:${D.tel}?body=${encodeURIComponent(msg)}`, textContent: D.t.sendSms }));
    const status = el('p', { role: 'status' });
    const copy = el('button', { type: 'button', className: 'btn btn-line', textContent: D.t.copy });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(msg); status.textContent = D.t.copied; }
      catch { status.textContent = D.t.copyFail; }
    });
    actions.append(copy);
    result.replaceChildren(
      el('h3', { textContent: D.t.ready }),
      el('pre', { textContent: msg }),
      ...(D.telegram || D.tel ? [] : [el('p', { className: 'todo', textContent: D.t.noContact })]),
      actions, status,
    );
    result.hidden = false;
    result.focus();
  });
})();
