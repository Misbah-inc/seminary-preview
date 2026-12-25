// Address that receives the "Register interest" form. Leave empty while in preview.
const FORM_ENDPOINT = "";

const menuBtn = document.querySelector('.mb');
const menu = document.querySelector('.hd nav');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

// Mark the current season (calculated calendar, so it can differ by a day from sighting).
try {
  const m = +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' }).format(new Date());
  const s = m >= 10 ? 'shawwal' : m >= 7 ? 'rajab' : m >= 3 ? 'rabi' : m >= 1 ? 'muharram' : '';
  if (s) document.querySelectorAll(`[data-season="${s}"] .now`).forEach(e => { e.hidden = false; });
} catch (e) { /* the label is optional */ }

const form = document.querySelector('#interest');
if (form) {
  const courses = [...form.elements.course];
  const wanted = new URLSearchParams(location.search).get('course');
  const match = courses.find(x => x.value === wanted);
  if (match) match.checked = true;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = form.querySelector('.err');
    const done = document.querySelector('#done');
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
      form.hidden = true;
      say('Thank you. We will email you when registration opens.');
    } catch (_) {
      err.textContent = 'Your answers could not be sent. Please check your connection and try again.';
      err.hidden = false;
    }
    btn.disabled = false;
  });
}

// When opened straight from a folder (no web server), point folder links at their index.html.
if (location.protocol === 'file:') {
  document.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (/^\.{1,2}\//.test(h)) a.setAttribute('href', h.replace(/\/(?=$|[?#])/, '/index.html'));
  });
}
