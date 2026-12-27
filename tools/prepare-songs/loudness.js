// How loud something sounds to people, in LUFS (the same measure radio and streaming use, ITU-R BS.1770).
// Closer to 0 is louder. Three more or less is a clear difference.
function loudness(channels) {
  // Two filters that hear like an ear: more treble, less deep bass. These numbers are for 48000 samples per second
  const filter = (x, [b0, b1, b2, a1, a2]) => {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  };
  const heard = channels.map((c) => filter(filter(c, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]));
  const powers = [];
  for (let from = 0; from + 19200 <= heard[0].length; from += 4800) {
    let sum = 0;
    for (const c of heard) for (let i = from; i < from + 19200; i++) sum += c[i] * c[i];
    powers.push(sum / 19200);
  }
  const level = (p) => -0.691 + 10 * Math.log10(p);
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  // Quiet parts don't count, or a long pause would make a loud song look soft
  const loud = powers.filter((p) => level(p) > -70);
  const gate = level(mean(loud)) - 10;
  return level(mean(loud.filter((p) => level(p) > gate)));
}

module.exports = { loudness };
