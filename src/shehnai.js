/* The shehnai: one player carries the tune, a second holds the base note under it. The tune is our own, in the
   five-note scale of Bhupali. Notes are written as name and length in drum steps:
   S R G P D, a comma for the octave below, a quote mark for the octave above, - for a breath,
   (R)G touches R on the way into G, and ~ slides slowly into the note. */
export const SA = 318; // the drums in dhol.js are tuned to this note
const TUNE = `
  G3 R1 S2 (S)R2   (R)G4 P2 G2      R3 G1 R2 S2    ~S6 -2
  G2 G1 P1 (P)D2 P2   D1 P1 G2 R2 (R)G2   R2 S1 R1 G1 R1 D,2   ~S6 -2
  P3 D1 ~S'4   S'2 R'1 S'1 (S')D2 P2   D2 S'1 D1 P2 G2   (D)P6 -2
  G1 P1 D1 P1 (P)G2 R2   G3 R1 S2 D,2   R1 G1 P1 G1 R2 S2   ~S6 -2`;
const RATIO = { S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3 };
const pitch = (n) => RATIO[n[0]] * (n[1] === ',' ? .5 : n[1] === "'" ? 2 : 1);
export const NOTES = {}; export let LENGTH = 0;
for (const w of TUNE.trim().split(/\s+/)) {
  const [, slide, touch, name, len] = w.match(/^(~?)(?:\((.+?)\))?([SRGPD][,']?|-)(\d+)$/), n = +len;
  NOTES[LENGTH] = name === '-' ? { rest: true, len: n } : { r: pitch(name), len: n, slide: !!slide, touch: touch && pitch(touch) }; LENGTH += n;
}

/* A double reed: a buzzing tone rich in overtones, shaped by the bore and the brass bell. */
function reed(ctx, out, pan) {
  const N = 26, re = new Float32Array(N), im = new Float32Array(N); for (let h = 1; h < N; h++) im[h] = (h === 1 ? .55 : h === 2 ? .95 : h === 3 ? 1 : h === 4 ? .8 : 2.7 / h) * (h % 2 ? 1 : -1);
  const o = ctx.createOscillator(); o.setPeriodicWave(ctx.createPeriodicWave(re, im)); o.frequency.value = SA;
  const breath = ctx.createBufferSource(), nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; breath.buffer = nb; breath.loop = true;
  const air = ctx.createGain(); air.gain.value = .035; const shape = [['highpass', 260, .7, 0], ['peaking', 1150, 1.3, 7], ['peaking', 2700, 1.8, 8], ['lowpass', 6200, .5, 0]].map(([type, f, q, g]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; });
  const env = ctx.createGain(), p = ctx.createStereoPanner(), wobble = ctx.createOscillator(), depth = ctx.createGain(); env.gain.value = 0; p.pan.value = pan; wobble.frequency.value = 5.3; depth.gain.value = 0;
  wobble.connect(depth); depth.connect(o.detune); o.connect(shape[0]); breath.connect(air); air.connect(shape[0]); shape.reduce((a, b) => (a.connect(b), b)); shape.at(-1).connect(env); env.connect(p); p.connect(out); o.start(); breath.start(); wobble.start();
  return { f: o.frequency, env: env.gain, depth: depth.gain };
}
export function shehnai(ctx, out) {
  const lead = reed(ctx, out, .22), base = reed(ctx, out, .42), LOUD = .2; let sounding = false; lead.env.value = 0;
  return { play(k, at, STEP) {
    const n = NOTES[((k % LENGTH) + LENGTH) % LENGTH]; if (!n) return; const t = Math.max(ctx.currentTime, at), v = LOUD * (.92 + Math.random() * .16) * (n.r > 1.6 ? .88 : 1);
    lead.depth.setTargetAtTime(0, t, .03);
    if (n.rest) { lead.env.setTargetAtTime(0, t, .05); base.env.setTargetAtTime(LOUD * .20, t, .12); sounding = false; return; }
    if (n.touch) { lead.f.setTargetAtTime(SA * n.touch, t, .007); lead.f.setTargetAtTime(SA * n.r, t + .065, .016); } else lead.f.setTargetAtTime(SA * n.r, t, n.slide && sounding ? .075 : sounding ? .015 : .006);
    if (sounding) lead.env.setTargetAtTime(v * .62, t, .008); lead.env.setTargetAtTime(v, t + (sounding ? .028 : 0), .028); // the tongue marks each note
    if (n.len >= 3) { lead.depth.setTargetAtTime(13, t + .32, .22); lead.env.setTargetAtTime(v * 1.12, t + .3, .3); }
    base.env.setTargetAtTime(LOUD * .26, t, .4); sounding = true;
  }, rest() { lead.env.cancelScheduledValues(ctx.currentTime); lead.env.setTargetAtTime(0, ctx.currentTime, .03); sounding = false; } };
}
