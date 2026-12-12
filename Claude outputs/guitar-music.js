// Background music built on Erik's guitar loop (Test_gitarr_1), moved up a fifth from G to D so it shares
// the start-screen music's chords. Played with the game's own voices (piano, swell, wood). No sound files.
// Usage: const gm = makeGuitarMusic({ piano, swell, wood, N }); then call gm.bar(t, o) once every gm.barLen seconds.
// 96 beats a minute, eight eighth notes to the bar, so one bar is 2.5 s. One full round of the form is 48 bars, 2 minutes.
function makeGuitarMusic(v) {
  const { piano, swell, wood, N } = v;
  const E = 60 / 96 / 2, barLen = 8 * E;
  // Chord voicings: pad = the low piano note and the swells, s = the picked notes, low to high
  // (root, the inner string, the octave, the top note), top = notes the loose melody can pick from.
  // D and G keep the guitar's open A and D strings ringing through, as in the recording.
  const VO = {
    D: { pad: 38, s: [50, 57, 62, 69], top: [64, 66, 69, 71, 74] },
    G: { pad: 31, s: [55, 57, 62, 67], top: [62, 66, 67, 69, 71, 74] },
    Bm: { pad: 35, s: [59, 62, 66, 69], top: [62, 64, 66, 69, 71, 74] },
    Gmaj7: { pad: 31, s: [55, 62, 66, 69], top: [62, 64, 66, 69, 71, 74] },
    Em7: { pad: 40, s: [52, 59, 62, 67], top: [62, 64, 66, 67, 71, 74] },
    Asus: { pad: 33, s: [57, 62, 64, 69], top: [62, 64, 69, 71, 74, 76] },
    A: { pad: 33, s: [57, 61, 64, 69], top: [61, 64, 69, 71, 73, 76] }
  };
  // The form. A is the recorded loop: four bars of D, three of G, one of B minor (the guitar's minor turn).
  // The first minor turn comes after two rounds, about 38 s in.
  // B carries on from that minor turn: B minor, G major 7, D, A suspended, A, then again with E minor 7 in place of D.
  const A = ['D', 'D', 'D', 'D', 'G', 'G', 'G', 'Bm'];
  // the same loop without the minor turn, so the minor is saved for the rounds that lead somewhere
  const A0 = ['D', 'D', 'D', 'D', 'G', 'G', 'G', 'G'];
  const B = ['Bm', 'Bm', 'Gmaj7', 'Gmaj7', 'D', 'D', 'Asus', 'A', 'Bm', 'Bm', 'Gmaj7', 'Gmaj7', 'Em7', 'Em7', 'Asus', 'A'];
  // fig: how the bar is picked. full = the softened guitar figure, thin = a few notes only.
  // loose = how many loose melody notes the bar may get. walk = the bass walk-up into G from the recording.
  const SECTIONS = [
    { bars: A0, fig: 'full', loose: 0, walk: false },
    { bars: A, fig: 'full', loose: 1, walk: true },
    { bars: B, fig: 'full', loose: 1, walk: false },
    { bars: A0, fig: 'thin', loose: 0, walk: false },
    { bars: A, fig: 'full', loose: 1, walk: true }
  ];
  const FORM = [];
  SECTIONS.forEach((sec, si) => sec.bars.forEach((c, i) => FORM.push({ c, fig: sec.fig, loose: sec.loose, walk: sec.walk, si, i, n: sec.bars.length })));
  const R = Math.random;
  const hum = () => (R() - 0.5) * 0.016;
  // The softened figure. The recording picks every eighth note, mostly the low G and the open D string
  // (thirteen notes a bar). This keeps the same grouping, 3 + 3 + 2 eighths, with four or five notes a bar
  // that ring longer: root on 1, the inner string, the octave on the 4th eighth and the inner string again on the 7th.
  // The recording's high last note of each figure got tiresome on the same note every bar, so it is played
  // separately below and moves around.
  const FIG = {
    full: [[0, 0, 0.62, 5], [2, 1, 0.26, 3.5], [3, 2, 0.4, 4], [5, 1, 0.18, 3, 0.3], [6, 1, 0.26, 4]],
    thin: [[0, 0, 0.55, 6], [3, 2, 0.3, 4.5], [6, 1, 0.22, 5, 0.7]]
  };
  let k = 0, prev = null, lastTop = 69;
  const bar = (t, o) => {
    const b = FORM[k % FORM.length], vo = VO[b.c], next = FORM[(k + 1) % FORM.length];
    // a gentle swell over each section: a little louder in the middle, softer at the ends
    const arc = 0.85 + 0.25 * Math.sin(Math.PI * (b.i + 0.5) / b.n);
    // pads: only when the chord changes, held until the next change
    if (b.c !== prev) {
      let len = 1; while (len < 8 && FORM[(k + len) % FORM.length].c === b.c) len++;
      const L = len * barLen;
      piano(t, N(vo.pad), 0.42, Math.min(7, L + 1.5), o);
      [0, 7].forEach((d) => swell(t, N(vo.pad + 12 + d), b.fig === 'thin' ? 0.7 : 0.5, L + 1.2, o, Math.min(2.2, L * 0.4), 900));
    }
    prev = b.c;
    // the bass walk-up into G (two bass notes on the 6th and 7th eighth), as in the recording's second round
    const walk = b.walk && next.c === 'G' && b.c === 'D';
    FIG[b.fig].forEach(([s, vi, g, len, p]) => {
      if (p && R() > p) return;
      if (walk && s >= 5) return;
      piano(t + s * E + hum() + (vi === 3 ? 0.012 : 0), N(vo.s[vi]), g * arc, len, o);
    });
    // the high note: in most bars, but it moves. It steps to a nearby chord note (never the same note twice in a row),
    // so over a few bars it makes a slow little tune. It lands on the 7th eighth most often, sometimes on the 5th or 8th,
    // now and then an octave down among the inner strings. Soft, a little louder at the end of each four-bar phrase.
    const pTop = b.fig === 'thin' ? 0.35 : 0.75;
    if (!walk && R() < pTop) {
      const near = vo.top.filter((m) => m !== lastTop && Math.abs(m - lastTop) <= 5);
      const pool = near.length ? near : vo.top.filter((m) => m !== lastTop);
      let m = pool[Math.floor(R() * pool.length)]; lastTop = m;
      if (m >= 66 && R() < 0.15) m -= 12;
      const r = R(), slot = r < 0.6 ? 6 : r < 0.8 ? 4 : r < 0.92 ? 7 : 5;
      const g = (b.i % 4 === 3 ? 0.26 : 0.15 + 0.08 * R()) * arc;
      piano(t + slot * E + hum() + 0.012, N(m), g, 4.5, o);
    }
    if (walk) { piano(t + 5 * E + hum(), N(52), 0.36, 1.2, o); piano(t + 6 * E + hum(), N(54), 0.4, 1.2, o); }
    // loose melody notes on top, like the start-screen music
    for (let i = 0; i < b.loose; i++) {
      if (R() < 0.45) continue;
      const m = vo.top[Math.floor(R() * vo.top.length)];
      piano(t + (1 + Math.floor(R() * 6)) * E + hum(), N(m), 0.3, 4, o);
    }
    // a soft wood knock at the end of some rounds of A
    if (b.i === b.n - 1 && b.n === 8 && R() < 0.5) wood(t + 7 * E, N(81), 0.1, o);
    k++;
  };
  return { bar, barLen, formBars: FORM.length, reset() { k = 0; prev = null; lastTop = 69; } };
}
if (typeof module !== 'undefined') module.exports = { makeGuitarMusic };
