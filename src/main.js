import { createScene } from './scene.js';
import { createSong } from './song.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const both = (hi, en) => `<span lang="hi">${hi}</span><span lang="en">${en}</span>`;

/* ---------- content: edit the dates here once the committee announces them ---------- */
const START = '2027-04-07'; // Kalash Sthapana
const LAST = '2027-04-16';
const days = [
  ['2027-04-06', 'कलश शोभायात्रा', 'Kalash procession', 'प्रातः शोभायात्रा, सायं भजन-कीर्तन', 'Procession in the morning, bhajan-kirtan in the evening'],
  ['2027-04-07', 'कलश स्थापना', 'Kalash Sthapana', 'नवरात्र का प्रथम दिवस', 'First day of Navratri'],
  ['2027-04-12', 'बेलन्योति', 'Belnyoti', 'बिल्व वृक्ष को निमंत्रण', 'Invitation to the bel tree'],
  ['2027-04-13', 'महासप्तमी', 'Maha Saptami', 'रात्रि में निशा पूजा एवं प्रतियोगिता', 'Nisha Puja and a competition at night'],
  ['2027-04-14', 'महाष्टमी', 'Maha Ashtami', 'रात्रि में सांस्कृतिक कार्यक्रम', 'Cultural programme at night'],
  ['2027-04-15', 'महानवमी', 'Maha Navami', 'हवन, कुमारी-बटुक भोजन, रात्रि में सांस्कृतिक कार्यक्रम', 'Havan, Kumari-Batuk Bhojan, cultural programme at night'],
  ['2027-04-16', 'विजयादशमी', 'Vijayadashami', 'देवी प्रतिमा का विसर्जन', 'Immersion of the goddess'],
];
const videos = [
  ['1rIQ9C3xDG4', 'चैती दुर्गा पूजा स्थान, सरिसब', 'Chaiti Durga Puja Sthan, Sarisab'],
  ['lkUxfE-eXX4', 'माँ बेल्ही भगवती की आरती, 2024', 'Aarti of Maa Belhi Bhagwati, 2024'],
  ['z_FMq8404i4', 'माँ भगवती की प्रतिमा का विसर्जन', 'Visarjan of Mata Rani'],
  ['gz00Tf0XuhA', 'प्रतिमा निर्माण हेतु मृत्तिका पूजन', 'Worship of the clay for the image'],
  ['cEtWYJacMfo', 'चैती दुर्गा पूजा, 2020', 'Chaiti Durga Puja, 2020'],
];

/* ---------- language ---------- */
function setLang(l) {
  root.dataset.lang = root.lang = l;
  try { localStorage.setItem('lang', l); } catch {}
}
let saved; try { saved = localStorage.getItem('lang'); } catch {}
if (saved === 'en') setLang('en');
$('#lang').onclick = () => setLang(root.dataset.lang === 'hi' ? 'en' : 'hi');

/* ---------- programme ---------- */
const local = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (d, l, o) => new Intl.DateTimeFormat(l, o).format(d);
$('#days').innerHTML = days.map(([iso, h, e, hd, ed]) => {
  const d = local(iso), w = { weekday: 'long' };
  return `<li><time datetime="${iso}">${d.getDate()}<i>${both(`अप्रैल, ${fmt(d, 'hi-IN', w)}`, `April, ${fmt(d, 'en-GB', w)}`)}</i></time><strong>${both(h, e)}</strong><span>${both(hd, ed)}</span></li>`;
}).join('');

/* ---------- countdown, in Indian time ---------- */
const target = new Date(`${START}T00:00:00+05:30`), end = new Date(`${LAST}T23:59:59+05:30`);
const units = $('.units');
units.innerHTML = [['दिन', 'days'], ['घंटे', 'hours'], ['मिनट', 'minutes'], ['सेकंड', 'seconds']].map(([h, e]) => `<div><span class="num">0</span><small>${both(h, e)}</small></div>`).join('');
const nums = [...units.querySelectorAll('.num')];
function tick() {
  const now = Date.now(), s = Math.max(0, Math.floor((target - now) / 1000));
  if (!s) {
    units.innerHTML = `<p class="num">${now > end ? both('जय माता दी', 'Jai Mata Di') : both('पूजा महोत्सव जारी है', 'The puja is under way')}</p>`;
    if (now > end) $('#clock .date').innerHTML = both('आगामी पूजा की तिथियाँ शीघ्र घोषित होंगी', 'Dates for the next puja will follow');
    return;
  }
  [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) => { const t = i ? String(n).padStart(2, '0') : String(n); if (nums[i].textContent !== t) nums[i].textContent = t; });
  setTimeout(tick, 1000 - (now % 1000) + 5);
}
tick();

/* ---------- videos (YouTube loads only after a click) ---------- */
$('#vids').innerHTML = videos.map(([id, h, e]) =>
  `<div class="vid"><button type="button" data-id="${id}" aria-label="${h} / ${e}"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg"></button><p>${both(h, e)}</p></div>`).join('');
$('#vids').onclick = (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1`;
  f.allow = 'autoplay; encrypted-media; fullscreen'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.title = b.getAttribute('aria-label');
  b.replaceWith(f); songWanted = false; song?.toggle(false); // one sound at a time
};

/* ---------- bhajan: soft down the road, full at the gate ---------- */
let song = null, songWanted = true;
const songButton = $('#sound');
function startSong() {
  const near = () => {
    const beyond = Math.max(0, scrollY - top - span) / innerHeight; // softer again once the page is being read
    return beyond > 0 ? Math.max(0, 1 - beyond * 1.1) : Math.min(1, Math.max(0, (pos ?? 0) / 3));
  };
  createSong(near, (on) => { songButton.setAttribute('aria-pressed', on); if (on) enter(); }, () => { if (!entered) { root.classList.add('waiting'); welcome.hidden = false; $('main').inert = true; } })
    .then((s) => { song = s; songButton.hidden = false; if (!songWanted) s.toggle(false); if (import.meta.env.DEV) window.__song = s; })
    .catch((e) => { console.warn('The bhajan could not be loaded', e); songButton.hidden = true; enter(); });
}
songButton.onclick = () => song?.toggle();
/* Shown only where the browser keeps a page silent until it is touched: one tap opens the page and starts the bhajan */
const welcome = $('#welcome'); let entered = false;
function enter() { if (entered) return; entered = true; root.classList.remove('waiting'); $('main').inert = false; setTimeout(() => { welcome.hidden = true; }, 900); }
welcome.onclick = enter;

/* ---------- the journey: scroll moves the camera and the hour, the tractor keeps rolling ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const journey = $('#journey'), says = [...document.querySelectorAll('.say')], N = says.length;
const smooth = (x) => x * x * (3 - 2 * x);
let top = 0, span = 1;
const measure = () => { top = journey.offsetTop; span = Math.max(1, journey.offsetHeight - innerHeight); };
function place() {
  const t = Math.min(1, Math.max(0, (scrollY - top) / span)) * (N - 1), i = Math.min(N - 2, Math.floor(t)), f = t - i;
  return still ? Math.round(t) : i + smooth(Math.min(1, Math.max(0, (f - 0.16) / 0.68))); // rests at each view
}
let scene = null, pos = null, last = performance.now(), shown = 0;
measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure);
/* Even pace. Never more than 60 pictures a second. A struggling device first gets fewer pixels, then a steady 30. */
let cap = 60, q = 1, seen = 0, sum = 0, before = 0, settled = false;
function pace(ms) {
  if (ms > 120) { seen = sum = 0; return; } // a hidden tab or a page change, not slowness
  sum += ms; if (++seen < 70) return;
  const avg = sum / seen; seen = sum = 0;
  if (cap === 30 || settled) { if (cap === 60 && avg > 27) settled = false; return; }
  if (before && avg > before * 0.92 && avg < 27) { q = 1; before = 0; settled = true; scene.setQuality(q); return; } // pixels were not the limit
  if (avg < 20.5) { before = 0; return; }
  if (q > 0.7) { before = avg; q = q === 1 ? 0.84 : 0.7; scene.setQuality(q); } else if (avg > 27) cap = 30;
}
function frame(t) {
  requestAnimationFrame(frame);
  if (t - last < 1000 / cap - 5) return;
  const gap = t - last;
  const real = Math.min(1, Math.max(0, (t - last) / 1000)); last = t;
  const past = scrollY > top + span + innerHeight * 0.85;
  root.classList.toggle('past', past); if (scrollY > top + span + innerHeight) return;
  const goal = place(); pos = pos === null || still ? goal : pos + (goal - pos) * (1 - Math.exp(-real * 4.5));
  const k = Math.abs(goal - Math.round(goal)) < 0.3 ? Math.round(goal) : -1;
  if (k !== shown) { shown = k; says.forEach((s, i) => s.classList.toggle('on', i === k)); }
  if (scene && !still) pace(gap);
  scene?.render(pos, still ? 0 : Math.min(0.05, real));
}
requestAnimationFrame(frame);
startSong(); // first of all, before the scene is built
createScene($('#world'), still).then((s) => { scene = s; seen = sum = 0; new ResizeObserver(() => { measure(); s.resize(); }).observe($('#world')); if (import.meta.env.DEV) window.__s = s, window.__level = () => [q, cap]; root.classList.add('ready'); setTimeout(() => s.welcome().catch((e) => console.warn('The villagers could not be loaded', e)), 300); })
  .catch((e) => console.warn('3D scene unavailable, showing the page without it', e));
