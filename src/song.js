/* The bhajan in the background, sound only, from public/bhajan.mp3.
   It starts by itself where the browser allows sound; elsewhere it starts at the visitor's first tap, click or key. */
export const SONG = { file: 'bhajan.mp3', from: 36, volume: .7 }; // from: the second of the file where it starts, and starts again

/* changed(playing) is told whenever the sound starts or stops. Rejects when there is no such file. */
export async function createSong(changed) {
  const a = new Audio(); a.preload = 'auto'; a.volume = SONG.volume;
  await new Promise((ok, no) => { a.onloadedmetadata = ok; a.onerror = () => no(new Error('public/' + SONG.file + ' is missing or cannot be played')); a.src = import.meta.env.BASE_URL + SONG.file; });
  const from = SONG.from < a.duration ? SONG.from : 0; a.currentTime = from;
  let wanted = true;
  const on = ['click', 'touchend', 'keydown'], play = () => a.play().then(drop, () => {}); // refused: the first tap asks again
  const first = (e) => { if (wanted && !e.target.closest?.('#sound,#vids')) play(); };
  function drop() { for (const t of on) document.removeEventListener(t, first, true); }
  a.onplaying = () => changed(true); a.onpause = () => changed(false);
  a.onended = () => { a.currentTime = from; if (wanted) play(); };
  // quiet while the visitor is in another tab or app
  document.addEventListener('visibilitychange', () => { if (document.hidden) a.pause(); else if (wanted) play(); });
  for (const t of on) document.addEventListener(t, first, true);
  play();
  return {
    audio: a, get playing() { return !a.paused; },
    toggle(v = a.paused) { wanted = v; if (v) play(); else { drop(); a.pause(); } },
  };
}
