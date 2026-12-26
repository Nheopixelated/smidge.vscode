// The mascot panel: the picture, one line of speech, and the SMASH button.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  app.innerHTML = `
    <canvas class="pixels stage" role="img" aria-label="Smidge, a small orange creature in a wizard hat"></canvas>
    <p class="speech" aria-live="polite"></p>
    <div class="row">
      <button class="smash" id="smash">SMASH!</button>
      <button class="quiet" id="motion"></button>
    </div>`;
  const mascot = new window.Mascot(app.querySelector('canvas'));
  const speech = app.querySelector('.speech');
  const motion = document.getElementById('motion');
  const send = (name) => vscode.postMessage({ type: 'do', name });
  document.getElementById('smash').onclick = () => send('smash');
  motion.onclick = () => send('toggleAnimations');

  let resting = '';
  let timer;
  function restingLine(claude) {
    if (!claude.connected) return "I'm Smidge! Press SMASH if you dare.";
    if (claude.quiet) return "I haven't heard from Claude for a while.";
    if (claude.status === 'idle') return "Claude isn't working right now.";
    return `${claude.activity[0] ? claude.activity[0].text : 'Claude is busy'}.`;
  }

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'state') {
      const { claude, animations } = data.state;
      mascot.setAnimate(animations);
      // "coding" is a one-time SMASH; between edits Claude is simply thinking.
      mascot.setMood(claude.status === 'coding' ? 'thinking' : claude.status);
      motion.textContent = animations ? 'Animations: on' : 'Animations: off';
      const before = resting;
      resting = restingLine(claude);
      if (!speech.textContent || speech.textContent === before) speech.textContent = resting;
    } else if (data.type === 'react') {
      mascot.react(data.kind);
      if (data.text) {
        speech.textContent = data.text;
        clearTimeout(timer);
        timer = setTimeout(() => { speech.textContent = resting; }, 4500);
      }
    }
  });
  vscode.postMessage({ type: 'ready' });
})();
