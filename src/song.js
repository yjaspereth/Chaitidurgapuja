/* The bhajan from the gate, sound only, from public/bhajan.mp3: soft and a little muffled down the road, full and clear on arrival.
   It starts by itself the moment the page opens, wherever the browser allows sound. Where it does not, held() is told, and the
   visitor's first tap, click or key anywhere starts it: browsers let no page make a sound before that. */
export const SONG = {
  file: 'bhajan.mp3', // already cut to begin at 0:36 of the song
  from: 0, // the second of the file where it starts, and starts again
  far: .26, gate: .65, // loudness down the road and at the gate, 0 to 1
};
/* near: 0 = far down the road, 1 = at the gate. cut: how much of the treble comes through */
export const loudness = (near) => ({ gain: SONG.far + (SONG.gate - SONG.far) * near ** 1.6, cut: 2400 * (18000 / 2400) ** near });

/* near() says how close Maiya is. changed(playing) is told whenever the sound starts or stops, held() when the browser wants a tap first.
   Rejects when there is no such file. */
export async function createSong(near, changed, held) {
  // set up at once, not after the file has arrived, so that even a very early tap counts
  const a = new Audio(); a.preload = 'metadata'; // the rest comes as it plays: loading it all ahead kept the 3D scene waiting on mobile data
  const ready = new Promise((ok, no) => { a.onloadedmetadata = ok; a.onerror = () => no(new Error('public/' + SONG.file + ' is missing or cannot be played')); }); a.src = import.meta.env.BASE_URL + SONG.file;
  // through Web Audio, because an iPhone ignores the volume of a plain player
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), air = ctx.createBiquadFilter(), level = ctx.createGain();
  air.type = 'lowpass'; air.Q.value = .4; ctx.createMediaElementSource(a).connect(air).connect(level).connect(ctx.destination);
  const follow = (slow) => { const { gain, cut } = loudness(near()); for (const [p, v] of [[level.gain, gain], [air.frequency, Math.min(cut, ctx.sampleRate / 2)]]) slow ? p.setTargetAtTime(v, ctx.currentTime, slow) : p.value = v; };
  follow(0);
  let wanted = true, heard = false, timer = 0, told = null;
  const sounding = () => !a.paused && ctx.state === 'running', start = () => { if (Math.abs(a.currentTime - SONG.from) > .3) a.currentTime = SONG.from; };
  function tell() {
    const s = sounding(); if (s === told) return; told = s; clearInterval(timer);
    if (s) { drop(); if (!heard) { heard = true; start(); } timer = setInterval(follow, 60, .2); }
    changed(s);
  }
  const on = ['click', 'touchend', 'keydown'], first = (e) => { if (wanted && !e.target.closest?.('#sound,.vid')) play(); };
  const refused = () => { if (!wanted || sounding() || document.hidden) return; for (const t of on) document.addEventListener(t, first, true); if (!heard) held?.(); };
  function drop() { for (const t of on) document.removeEventListener(t, first, true); }
  function play() { ctx.resume().catch(() => {}); a.play().then(() => setTimeout(refused, 600), (e) => { if (e.name === 'NotAllowedError') refused(); }); }
  a.onplaying = a.onpause = ctx.onstatechange = tell;
  a.onended = () => { start(); if (wanted) play(); };
  // quiet while the visitor is in another tab or app
  document.addEventListener('visibilitychange', () => { if (document.hidden) a.pause(); else if (wanted) play(); });
  for (const t of on) document.addEventListener(t, first, true);
  if (!document.hidden) play();
  await ready;
  return {
    audio: a, ctx, air, level, get playing() { return sounding(); },
    toggle(v = !sounding()) { wanted = v; if (v) play(); else { drop(); a.pause(); } },
  };
}
