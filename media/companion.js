// The mascot panel: the picture, his words, and the SMASH button.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="stage"><canvas class="pixels" role="img" aria-label="Smidge, a small square creature in a wizard hat, in a haunted forest at night"></canvas></div>
    <div class="talk"><p class="speech" aria-live="polite"><span></span></p></div>
    <div class="buttons">
      <button class="smash" id="smash">
        <svg viewBox="0 0 12 11" width="36" height="33" shape-rendering="crispEdges" aria-hidden="true">
          <path fill="#1d1230" d="M0 0h12v6H0zM4 6h4v5H4z"/><path fill="#a394c8" d="M3 1h6v1H3z"/><path fill="#6d5e96" d="M3 2h6v3H3z"/>
          <path fill="#fff0d2" d="M1 1h2v4H1zM9 1h2v4H9z"/><path fill="#8a5238" d="M5 6h2v4H5z"/>
        </svg>SMASH!</button>
      <button class="quiet" id="motion" role="switch"><span class="switch" aria-hidden="true"></span>Animations</button>
    </div>`;
  const stage = app.querySelector('.stage');
  const canvas = app.querySelector('canvas');
  const talk = app.querySelector('.talk');
  const speech = app.querySelector('.speech span');
  const motion = document.getElementById('motion');
  const mascot = new window.Mascot(canvas);
  const send = (name) => vscode.postMessage({ type: 'do', name });
  document.getElementById('smash').onclick = () => send('smash');
  motion.onclick = () => send('toggleAnimations');

  // Every square of the picture becomes 2, 3, 4... pixels. The picture fills the panel, and a little of the trees
  // on both sides may fall off. If that is too much, it gets smaller and stands in the middle.
  const W = 112;
  const H = 72;
  const SMIDGE = 46;
  function fit() {
    const wide = document.documentElement.clientWidth;
    let size = Math.ceil(wide / W);
    if (wide / size < 84) size--;
    while (size > 2 && window.innerHeight - H * size < 165) size--; // room for his words and the buttons
    const dots = window.devicePixelRatio || 1;
    size = Math.round(size * dots) / dots; // also sharp when Windows or VS Code is zoomed
    const left = Math.round((wide - W * size) / 2);
    canvas.style.width = `${W * size}px`;
    canvas.style.height = stage.style.height = `${H * size}px`;
    canvas.style.marginLeft = `${left}px`;
    talk.style.setProperty('--smidge', `${Math.round(left + SMIDGE * size - wide / 2)}px`); // the tail of the bubble points at him
  }
  fit();
  window.addEventListener('resize', fit);

  // Long file names are cut off, so the whole text is also in the tooltip
  function say(text) {
    if (speech.textContent === text) return;
    speech.textContent = text;
    speech.title = text;
    talk.classList.remove('new');
    void talk.offsetWidth; // starts the little hop again
    talk.classList.add('new');
  }

  function sayFor(text, time) { // and then back to what Claude is doing
    say(text);
    clearTimeout(timer);
    timer = setTimeout(() => say(resting), time);
  }
  const pick = (list, last) => { const other = list.filter((x) => x !== last); return other[Math.floor(Math.random() * other.length)]; };

  // Clicking Smidge is only for fun: no XP, and nothing is sent.
  const LINES = {
    giggle: ['Hee hee! That tickles.', 'Hey, my tummy!', 'Again, again!'],
    hop: ['Boing!', 'Eek! You scared me.', 'Whee!'],
    tip: ['Good evening!', 'At your service.', 'Nice hat, right?'],
    dizzy: ['Whoa, the trees are spinning.', 'I see six of you.', 'Too... many... pokes.']
  };
  let lastLine = '';
  mascot.onpoke = (kind) => { lastLine = pick(LINES[kind], lastLine); sayFor(lastLine, 2600); };

  // Every line still says clearly that Claude is not working. A new one each time Claude stops.
  const QUIET = ["Claude isn't working right now.", 'Claude is resting. So am I.', "Claude isn't working right now. I hear an owl.", 'Claude is resting. The moon looks nice.'];
  let quietLine = QUIET[0];
  let lastStatus = 'idle';

  let resting = '';
  let timer;
  function restingLine(claude) {
    if (!claude.connected) return "I'm Smidge! Press SMASH if you dare.";
    if (claude.quiet) return "I haven't heard from Claude for a while.";
    if (claude.status === 'idle') return quietLine;
    return `${claude.activity[0] ? claude.activity[0].text : 'Claude is busy'}.`;
  }

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'state') {
      const { claude, animations } = data.state;
      mascot.setAnimate(animations);
      document.body.classList.toggle('still', !animations);
      // "coding" is a one-time SMASH; between edits Claude is simply thinking.
      mascot.setMood(claude.status === 'coding' ? 'thinking' : claude.status);
      motion.setAttribute('aria-checked', String(Boolean(animations)));
      if (claude.status === 'idle' && lastStatus !== 'idle') quietLine = pick(QUIET, quietLine);
      lastStatus = claude.status;
      const before = resting;
      resting = restingLine(claude);
      if (!speech.textContent || speech.textContent === before) say(resting);
    } else if (data.type === 'look') {
      mascot.setLook(data.look);
    } else if (data.type === 'react') {
      mascot.react(data.kind);
      if (data.text) sayFor(data.text, 4500);
    }
  });
  vscode.postMessage({ type: 'ready' });
})();
