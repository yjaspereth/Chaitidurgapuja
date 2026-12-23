import { createWorld } from './world.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const both = (hi, en) => `<span lang="hi">${hi}</span><span lang="en">${en}</span>`;

/* ---------- content: edit the dates here once the committee announces them ---------- */
const START = '2027-04-07'; // Kalash Sthapana
const FIRST = '2027-04-06';
const LAST = '2027-04-16';
const days = [
  ['2027-04-06', 'कलश शोभायात्रा', 'Kalash procession', 'सुबह शोभायात्रा, शाम को भजन-कीर्तन', 'Procession in the morning, bhajan-kirtan in the evening'],
  ['2027-04-07', 'कलश स्थापना', 'Kalash Sthapana', 'नवरात्र का पहला दिन', 'First day of Navratri'],
  ['2027-04-12', 'बेलन्योति', 'Belnyoti', 'बेल वृक्ष को निमंत्रण', 'Invitation to the bel tree'],
  ['2027-04-13', 'महासप्तमी', 'Maha Saptami', 'रात में निशा पूजा और प्रतियोगिता', 'Nisha Puja and a competition at night'],
  ['2027-04-14', 'महाष्टमी', 'Maha Ashtami', 'रात में सांस्कृतिक कार्यक्रम', 'Cultural programme at night'],
  ['2027-04-15', 'महानवमी', 'Maha Navami', 'हवन, कुमारी-बटुक भोजन, रात में सांस्कृतिक कार्यक्रम', 'Havan, Kumari-Batuk Bhojan, cultural programme at night'],
  ['2027-04-16', 'विजयादशमी', 'Vijayadashami', 'देवी विसर्जन', 'Immersion of the goddess'],
];
const videos = [
  ['1rIQ9C3xDG4', 'चैती दुर्गा पूजा स्थान, सरिसब', 'Chaiti Durga Puja Sthan, Sarisab'],
  ['lkUxfE-eXX4', 'माँ बेल्ही भगवती की आरती, 2024', 'Aarti of Maa Belhi Bhagwati, 2024'],
  ['z_FMq8404i4', 'माता रानी का विसर्जन', 'Visarjan of Mata Rani'],
  ['gz00Tf0XuhA', 'मूर्ति के लिए मिट्टी पूजन', 'Worship of the clay for the image'],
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
  const d = local(iso), o = { day: 'numeric', month: 'long' }, w = { weekday: 'long' };
  return `<li><time datetime="${iso}">${both(fmt(d, 'hi-IN', o), fmt(d, 'en-GB', o))}<small>${both(fmt(d, 'hi-IN', w), fmt(d, 'en-GB', w))}</small></time><strong>${both(h, e)}</strong><span>${both(hd, ed)}</span></li>`;
}).join('');

const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const left = Math.round((local(START) - today) / 864e5);
$('#count').innerHTML =
  today > local(LAST) ? both('अगली पूजा की तिथियाँ जल्द', 'Dates for the next puja will follow')
  : today >= local(FIRST) ? `<b>${both('पूजा चल रही है', 'The puja is under way')}</b>`
  : `<b>${both(`${left} दिन`, `${left} days`)}</b>${both('चैत्र नवरात्र तक, 7 अप्रैल 2027', 'to Chaitra Navratri, 7 April 2027')}`;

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
  b.replaceWith(f);
};

/* ---------- scroll position -> place on the parikrama (0..5) ---------- */
const stops = [...document.querySelectorAll('.stop')];
const N = stops.length;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = (x) => x * x * (3 - 2 * x);
let marks = [];
function measure() {
  const vh = innerHeight;
  marks = stops.map((s, i) => (i ? s.offsetTop + (s.offsetHeight - vh) * 0.5 : 0));
}
let raw = 0; // unsmoothed position, used for the opening of the eyes
function place() {
  const y = scrollY;
  let i = 0; while (i < N - 1 && y >= marks[i + 1]) i++;
  if (i >= N - 1) return raw = N - 1;
  const t = Math.min(1, Math.max(0, (y - marks[i]) / (marks[i + 1] - marks[i])));
  raw = i + t;
  if (still.matches) return raw = i + Math.round(t);
  return i + smooth(Math.min(1, Math.max(0, (t - 0.18) / 0.64))); // rests at every stop
}

const ringG = $('#ring g');
const at = (a) => [Math.sin(a) * 34, -Math.cos(a) * 34];
ringG.innerHTML = stops.map((_, i) => { const [x, y] = at(i * Math.PI / 3); return `<circle r="3.5" cx="${x}" cy="${y}"/>`; }).join('');
const me = $('#me');

let world = null;
try { world = createWorld($('#world'), still.matches); }
catch (e) { console.warn('3D scene unavailable, showing the page without it', e); }

let pos = null, open = 0;
measure();
addEventListener('resize', () => { measure(); world?.resize(); });
document.fonts?.ready.then(measure);

let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const real = Math.min(1, Math.max(0, (t - last) / 1000)), dt = Math.min(0.05, real); last = t;
  const past = $('#solid').getBoundingClientRect().top <= 0;
  root.classList.toggle('past', $('#solid').getBoundingClientRect().top < innerHeight * 0.6);
  if (past) return;
  const goal = place();
  pos = pos === null || still.matches ? goal : pos + (goal - pos) * (1 - Math.exp(-real * 7)); // real time, so slow phones keep pace
  const [x, y] = at(pos * Math.PI / 3);
  me.setAttribute('cx', x); me.setAttribute('cy', y);
  const wide = Math.min(1, Math.max(0, (raw - 2.79) / 0.19)); // closed on arrival, open by the time you stop
  open = still.matches ? wide : open + (wide - open) * (1 - Math.exp(-real * 6));
  world?.render(pos, still.matches ? 0 : dt, open);
}
requestAnimationFrame(frame);

/* ---------- bell and lamp ---------- */
let ac;
$('#bell').onclick = () => {
  world?.ring();
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  const t = ac.currentTime;
  [[1, .30, 3.4], [2.01, .16, 2.4], [2.76, .12, 1.8], [4.07, .07, 1.1], [5.43, .05, .7]].forEach(([m, g, d]) => {
    const o = ac.createOscillator(), a = ac.createGain();
    o.frequency.value = 620 * m;
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d);
  });
};
let lit = 0;
$('#diya').onclick = () => {
  world?.lightDiya(); lit++;
  $('#diyaMsg').innerHTML = both(lit === 1 ? 'आपका दीप जल पर है। जय माँ बेल्ही भगवती।' : `आपके ${lit} दीप जल पर हैं।`, lit === 1 ? 'Your lamp is on the water. Jai Maa Belhi Bhagwati.' : `${lit} of your lamps are on the water.`);
};
