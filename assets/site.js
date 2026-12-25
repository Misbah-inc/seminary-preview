// Address that receives the "Register interest" form. Leave empty while in preview.
const FORM_ENDPOINT = "";

const menuBtn = document.querySelector('.mb');
const menu = document.querySelector('.hd nav');
function setMenu(open) {
  menu.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('menu-open')));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
});

const form = document.querySelector('#interest');
if (form) {
  const courses = [...form.elements.course];
  const wanted = new URLSearchParams(location.search).get('course');
  const match = courses.find(x => x.value === wanted);
  if (match) match.checked = true;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = form.querySelector('.err');
    const done = form.querySelector('#done');
    const say = t => { done.textContent = t; done.hidden = false; done.focus(); };
    err.hidden = true;
    if (!courses.some(x => x.checked)) {
      err.textContent = 'Please choose at least one course.';
      err.hidden = false; courses[0].focus(); return;
    }
    if (!FORM_ENDPOINT) { say('Preview only: this form is not connected yet, so nothing was sent or saved.'); return; }
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      say('Thank you. We will email you when registration opens.');
    } catch (_) {
      err.textContent = 'Your answers could not be sent. Please check your connection and try again.';
      err.hidden = false;
    }
    btn.disabled = false;
  });
}

// Search box: looks through assets/search.js, which the build writes from content.json.
const find = document.querySelector('.find');
const box = find.querySelector('input'), hits = find.querySelector('.hits'), none = find.querySelector('.none');
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '');
const local = location.protocol === 'file:';
function search() {
  const words = plain(box.value).split(/\s+/).filter(Boolean);
  hits.replaceChildren();
  const found = !words.length ? [] : window.FIND
    .map(([title, text, kind, to]) => {
      const t = plain(title), all = t + ' ' + plain(text + ' ' + kind);
      return words.every(w => all.includes(w)) && { title, kind, to, rank: words.every(w => t.includes(w)) ? 0 : 1 };
    })
    .filter(Boolean).sort((a, b) => a.rank - b.rank).slice(0, 7);
  for (const f of found) {
    const li = document.createElement('li'), a = document.createElement('a'), k = document.createElement('span');
    a.href = find.dataset.root + (local ? f.to.replace(/\/(?=$|#)/, '/index.html') : f.to);
    a.textContent = f.title; k.textContent = f.kind; a.append(k); li.append(a); hits.append(li);
  }
  hits.hidden = !found.length;
  none.hidden = !words.length || !!found.length;
  none.textContent = none.hidden ? '' : 'Nothing found. Try another word.';
}
const shut = () => { hits.hidden = none.hidden = true; };
box.addEventListener('input', search);
box.addEventListener('focus', search);
find.addEventListener('submit', e => { e.preventDefault(); search(); hits.querySelector('a')?.click(); });
find.addEventListener('keydown', e => {
  const all = [box, ...hits.querySelectorAll('a')], i = all.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
  } else if (e.key === 'Escape' && !(hits.hidden && none.hidden)) { e.stopPropagation(); box.focus(); shut(); }
});
find.addEventListener('focusout', e => { if (!find.contains(e.relatedTarget)) shut(); });
hits.addEventListener('click', () => { shut(); box.value = ''; if (menu.classList.contains('menu-open')) setMenu(false); });

// The season we are in (calculated calendar, so it can differ by a day from sighting).
let today = '';
try {
  const m = +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' }).format(new Date());
  today = m >= 10 ? 'shawwal' : m >= 7 ? 'rajab' : m >= 3 ? 'rabi' : m >= 1 ? 'muharram' : '';
} catch (_) { /* the label is optional */ }
document.querySelectorAll(`[data-season="${today}"] .now`).forEach(n => { n.hidden = false; });

// Sections that wait until they are seen before they play: the doors swing open, the lamps light up.
const seen = new IntersectionObserver(list => list.forEach(x => {
  if (x.isIntersecting) { x.target.classList.remove('wait'); seen.unobserve(x.target); }
}), { threshold: 0.3 });
document.querySelectorAll('.stage,.niches li').forEach(x => { x.classList.add('wait'); seen.observe(x); });

// The astrolabe: drag it, tap a month, or use the arrows.
const dial = document.querySelector('.dial');
if (dial) {
  const panels = [...document.querySelectorAll('.season')], marks = [...dial.querySelectorAll('.mo')];
  const svg = dial.querySelector('svg'), ring = dial.querySelector('.ring'), rete = dial.querySelector('.rete');
  let turn = 0, at = 0, grip = null;
  const set = t => { turn = t; ring.style.transform = `rotate(${t}deg)`; rete.style.transform = `rotate(${-t * 0.7}deg)`; };
  const show = i => {
    at = (i + panels.length) % panels.length;
    const p = panels[at];
    set(turn + ((-p.dataset.angle - turn) % 360 + 540) % 360 - 180);
    panels.forEach(x => { x.hidden = x !== p; });
    marks.forEach(x => x.classList.toggle('on', x.dataset.season === p.dataset.season));
  };
  const pick = id => show(panels.findIndex(p => p.dataset.season === id));
  const angle = e => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI; };
  svg.addEventListener('pointerdown', e => { grip = { last: angle(e), moved: 0, mark: e.target.closest('.mo') }; });
  svg.addEventListener('pointermove', e => {
    if (!grip) return;
    const a = angle(e), d = ((a - grip.last) % 360 + 540) % 360 - 180;
    grip.last = a; grip.moved += Math.abs(d);
    if (grip.moved > 3) { if (!svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId); dial.classList.add('held'); set(turn + d); }
  });
  const drop = () => {
    if (!grip) return;
    dial.classList.remove('held');
    if (grip.moved > 3) pick(marks.find(x => +x.dataset.m === Math.floor((((-turn % 360) + 360) % 360) / 30)).dataset.season);
    else if (grip.mark) pick(grip.mark.dataset.season);
    grip = null;
  };
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);
  const [back, next] = dial.querySelectorAll('button');
  dial.querySelector('.turn').hidden = false;
  back.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at + 1));
  pick(today || panels[0].dataset.season);
}

// A link to one question opens it.
const openAsked = () => { const d = document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') d.open = true; };
openAsked(); addEventListener('hashchange', openAsked);

// When opened straight from a folder (no web server), point folder links at their index.html.
if (location.protocol === 'file:') {
  document.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (/^\.{1,2}\//.test(h)) a.setAttribute('href', h.replace(/\/(?=$|[?#])/, '/index.html'));
  });
}
