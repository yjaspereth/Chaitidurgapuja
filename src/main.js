import { createScene } from './scene.js';
import { createSong } from './song.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const both = (hi, en) => `<span lang="hi">${hi}</span><span lang="en">${en}</span>`;

/* ---------- content. Tithis and times: Drik Panchang for April 2027 (sources in the footer) ---------- */
const START = '2027-04-07'; // Kalash Sthapana
const LAST = '2027-04-16';
const days = [ // date, tithi, name, what happens
  ['2027-04-06', 'अमावस्या', 'Amavasya', 'कलश शोभायात्रा', 'Kalash procession', 'प्रातः शोभायात्रा, सायं भजन-कीर्तन', 'Procession in the morning, bhajan-kirtan in the evening'],
  ['2027-04-07', 'शुक्ल प्रतिपदा', 'Shukla Pratipada', 'कलश स्थापना', 'Kalash Sthapana', 'मुहूर्त प्रातः 5:32 से 7:26 तक (दरभंगा)', 'Muhurat 5:32 to 7:26 am (Darbhanga)'],
  ['2027-04-12', 'षष्ठी, सायं 7:34 तक', 'Shashthi, until 7:34 pm', 'बेलन्योति', 'Belnyoti', 'बिल्व वृक्ष को निमंत्रण', 'Invitation to the bel tree'],
  ['2027-04-13', 'सप्तमी, सायं 5:28 तक', 'Saptami, until 5:28 pm', 'महासप्तमी', 'Maha Saptami', 'रात्रि में निशा पूजा एवं प्रतियोगिता', 'Nisha Puja and a competition at night'],
  ['2027-04-14', 'अष्टमी, अपराह्न 3:23 तक', 'Ashtami, until 3:23 pm', 'महाष्टमी', 'Maha Ashtami', 'रात्रि में सांस्कृतिक कार्यक्रम', 'Cultural programme at night'],
  ['2027-04-15', 'नवमी, अपराह्न 1:20 तक', 'Navami, until 1:20 pm', 'महानवमी', 'Maha Navami', 'हवन, कुमारी-बटुक भोजन, रात्रि में सांस्कृतिक कार्यक्रम', 'Havan, Kumari-Batuk Bhojan, cultural programme at night'],
  ['2027-04-16', 'दशमी, पूर्वाह्न 11:21 तक', 'Dashami, until 11:21 am', 'विजयादशमी', 'Vijayadashami', 'देवी प्रतिमा का विसर्जन', 'Immersion of the goddess'],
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
$('#days').innerHTML = days.map(([iso, th, te, h, e, hd, ed]) => {
  const d = local(iso), w = { weekday: 'long' };
  return `<li><time datetime="${iso}"><b>${d.getDate()}</b><span>${both(`अप्रैल, ${fmt(d, 'hi-IN', w)}`, `April, ${fmt(d, 'en-GB', w)}`)}</span></time><div><h3>${both(h, e)}</h3><p>${both(hd, ed)}</p></div><p class="tithi">${both(th, te)}</p></li>`;
}).join('');

/* ---------- header: menu on small screens, and the section being read ---------- */
const bar = $('#bar'), menu = $('#menu'), links = [...document.querySelectorAll('#nav a')], parts = links.map((a) => $(a.getAttribute('href')));
const setMenu = (on) => { bar.classList.toggle('menu', on); menu.setAttribute('aria-expanded', on); };
menu.onclick = () => setMenu(!bar.classList.contains('menu'));
$('#nav').onclick = (ev) => { if (ev.target.closest('a')) setMenu(false); };
addEventListener('click', (ev) => { if (!bar.contains(ev.target)) setMenu(false); });
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && bar.classList.contains('menu')) { setMenu(false); menu.focus(); } });
function here() {
  const end = scrollY + innerHeight > document.documentElement.scrollHeight - 80, k = end ? parts.length - 1 : parts.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
  links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', here, { passive: true }); here();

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
$('#story').onclick = (ev) => {
  const b = ev.target.closest('button[data-id]'); if (!b) return;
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
  root.classList.toggle('past', scrollY > top + span + innerHeight * 0.5); // the marigolds belong to the gate, not to the page below
  if (scrollY > top + span + innerHeight) return;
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
