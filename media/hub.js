// Agent Hub, the page: the tools and chats on the left, one of them on the right. Everything a tool says is only ever
// put here as plain text. The page asks src/hub.js for everything, and it can't start a program or open an address itself.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  const STATES = { ready: 'Ready', working: 'Working', stopping: 'Stopping', stopped: 'Stopped', done: 'Done', error: 'Problem', open: 'In the terminal' };
  const COLORS = { Available: 'good', Running: 'busy', 'Needs setup': 'busy', Error: 'bad', 'Not allowed': 'bad', ready: 'good', done: 'good', working: 'busy', stopping: 'busy', open: 'busy', error: 'bad' };
  const LABELS = { step: 'Did', refused: 'Not allowed', error: 'Problem', note: 'Note', gone: 'Note' };

  let state = null;
  let chosen = { agent: null, chat: null }; // what stands on the right
  const chats = new Map(); // id -> { entries: Map(n -> { kind, text, node, body }), log, draft }
  const page = {};

  // ---------- Small helpers ----------
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'class') node.className = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat(Infinity)) if (child || child === 0) node.append(child);
    return node;
  }
  const send = (name, more) => vscode.postMessage({ type: 'hub', do: name, ...more });
  const button = (label, key, onclick, kind) => el('button', { class: kind, 'data-key': key, onclick }, label);
  const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const last = (folder) => folder.split(/[\\/]/).filter(Boolean).pop() || folder;
  const agentOf = (id) => state.agents.find((a) => a.id === id);
  const chatOf = (id) => state.sessions.find((s) => s.id === id);
  const busy = (s) => s.state === 'working' || s.state === 'stopping';

  // Puts new children in place without losing the keyboard's place
  function refill(node, ...children) {
    const key = node.contains(document.activeElement) && document.activeElement.dataset.key;
    node.replaceChildren(...children.flat(Infinity).filter(Boolean));
    if (key) [...node.querySelectorAll('[data-key]')].find((x) => x.dataset.key === key)?.focus({ preventScroll: true });
  }

  // A list whose rows stay the same nodes, so a click or the keyboard is never lost when a word changes
  function rows(list, kind) {
    const known = new Map();
    return (items) => {
      for (const [id, row] of known) if (!items.some((x) => x.id === id)) { row.node.remove(); known.delete(id); }
      items.forEach((item, place) => {
        let row = known.get(item.id);
        if (!row) {
          row = { mark: el('span', { class: 'mark' }), name: el('b'), more: el('span', { class: 'more' }), word: el('span', { class: 'word' }) };
          row.button = el('button', { class: 'row', 'data-key': `${kind}-${item.id}`, onclick: () => choose(kind === 'chat' ? { chat: item.id } : { agent: item.id }, true) },
            row.mark, el('span', { class: 'names' }, row.name, row.more), row.word);
          row.node = el('li', null, row.button);
          known.set(item.id, row);
        }
        set(row.name, item.name);
        set(row.more, item.more);
        set(row.word, item.word);
        row.mark.className = `mark ${COLORS[item.color] || ''}`;
        const on = chosen[kind] === item.id;
        if (on) row.button.setAttribute('aria-current', 'true'); else row.button.removeAttribute('aria-current');
        if (list.children[place] !== row.node) list.insertBefore(row.node, list.children[place] || null);
      });
    };
  }

  // ---------- The frame ----------
  function build() {
    page.news = el('p', { class: 'news', role: 'status' });
    page.safe = el('div', { class: 'safe' }, el('b', null, 'Safe mode'), el('span', null, 'You have not trusted this folder yet, so no tool can start here.'));
    page.chats = el('ul', { 'aria-labelledby': 'chats' });
    page.agents = el('ul', { 'aria-labelledby': 'tools' });
    page.hidden = el('ul', { 'aria-label': 'Hidden tools' });
    page.hiddenBox = el('details', null, el('summary', null, 'Hidden tools'), page.hidden);
    page.chatBox = el('section', null, el('h2', { id: 'chats' }, 'Open chats'), page.chats);
    page.drawChats = rows(page.chats, 'chat');
    page.drawAgents = rows(page.agents, 'agent');
    page.drawHidden = rows(page.hidden, 'agent');
    page.side = el('nav', { class: 'side', 'aria-label': 'Tools and chats' }, page.chatBox,
      el('section', null, el('h2', { id: 'tools' }, 'Tools'), page.agents, page.hiddenBox),
      el('div', { class: 'buttons' }, button('Add your own', 'add', () => send('add')), button('Look again', 'again', () => { send('ready'); news('Looked again.'); })));
    page.tool = el('section', { class: 'tool', 'aria-label': 'About this tool' });
    page.chat = buildChat();
    page.back = el('button', { class: 'back', onclick: () => { document.body.dataset.view = 'list'; page.side.querySelector('[aria-current]')?.focus(); } }, 'Back to the list');
    refill(app,
      el('header', { class: 'top' }, el('h1', null, 'Agent Hub'), el('p', { class: 'help' }, 'Talk to AI tools that are already on this computer. Nothing starts by itself.')),
      page.safe,
      el('div', { class: 'bench' }, page.side, el('div', { class: 'main' }, page.back, page.tool, page.chat)),
      page.news);
  }

  function buildChat() {
    const c = page.c = {
      name: el('h2'), state: el('span', { class: 'tag' }), how: el('p', { class: 'help' }), folder: el('p', { class: 'path' }),
      stop: button('Stop', 'stop', () => send('stop', { id: chosen.chat })),
      close: button('Close chat', 'close', () => { send('close', { id: chosen.chat }); page.leaving = chosen.chat; }),
      show: button('Show terminal', 'show', () => send('terminal', { id: chosen.chat }), 'go'),
      log: el('div', { class: 'log', role: 'log', 'aria-live': 'off', 'aria-label': 'The chat', tabindex: '0' }),
      links: el('div', { class: 'links' }),
      box: el('textarea', { rows: '3', 'aria-label': 'Your question', placeholder: 'Type your question', oninput: count, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(); } } }),
      send: button('Send', 'send', ask, 'go'), hint: el('span', { class: 'help' })
    };
    c.form = el('div', { class: 'form' }, c.box, el('div', { class: 'under' }, c.hint, c.send));
    return el('section', { class: 'chat', 'aria-label': 'Chat' },
      el('div', { class: 'head' }, el('div', { class: 'who' }, c.name, c.state), el('div', { class: 'buttons' }, c.show, c.stop, c.close)),
      c.folder, c.how, c.log, c.links, c.form);
  }

  let quiet;
  function news(text) {
    set(page.news, text);
    clearTimeout(quiet);
    if (text) quiet = setTimeout(() => set(page.news, ''), 12000);
  }

  // ---------- One tool ----------
  let drawnTool = '';
  function drawTool() {
    const a = agentOf(chosen.agent);
    if (!a) return;
    const now = JSON.stringify([a, state.trusted, state.folder, state.folders]);
    if (now === drawnTool) return;
    drawnTool = now;
    const can = a.found && a.status !== 'Not allowed';
    const line = (name, value) => value && el('div', null, el('dt', null, name), el('dd', null, value));
    refill(page.tool,
      el('div', { class: 'head' }, el('div', { class: 'who' }, el('h2', null, a.name), el('span', { class: `tag ${COLORS[a.status] || ''}` }, a.status), a.tried === false && el('span', { class: 'tag' }, 'Not tried yet'))),
      el('p', null, a.about),
      a.tried === false && el('p', { class: 'help' }, 'Not tried yet means: it is made after the maker\'s own description, but nobody has tested it here with the real tool. Something may not work.'),
      a.status === 'Needs setup' && el('p', { class: 'box' }, a.signIn),
      el('div', { class: 'buttons' },
        can && a.chat && button('New chat', 'new', () => send('new', { agent: a.id }), 'go'),
        can && a.terminal && button('Open in the terminal', 'terminal', () => send('terminal', { agent: a.id }), a.chat ? '' : 'go'),
        !a.found && !a.own && button('How to get it', 'install', () => send('install', { agent: a.id }), 'go'),
        button(a.own ? 'Remove' : a.off ? 'Show in the list' : 'Hide', 'remove', () => send('remove', { agent: a.id }), 'quiet')),
      !a.found && el('ol', { class: 'steps' }, (a.own ? ['The program is not at its place any more.', 'Remove this entry and add the tool again.']
        : [`Get ${a.name} from ${a.company}. "How to get it" shows you their page.`, a.signIn, 'Come back and press "Look again".']).map((x) => el('li', null, x))),
      el('dl', { class: 'facts' },
        line('Made by', a.own ? '' : a.company), !a.own && a.found && el('div', null, el('dt', null, 'Version'), el('dd', null, a.version || button('Check', 'check', (e) => { e.target.disabled = true; e.target.textContent = 'Checking...'; send('check', { agent: a.id }); }, 'link'))), line('Program', a.file), line('Words it gets', a.words.join(' ')),
        el('div', null, el('dt', null, 'Folder for new chats'), el('dd', null, state.folder || (state.folders > 1 ? 'You choose one of your open folders when you start.' : 'No folder is open yet.'), ' ',
          button(state.folder ? 'Change' : 'Choose', 'folder', () => send('folder'), 'link')))),
      el('h3', null, 'Good to know'),
      el('ul', { class: 'points' }, [...a.limits,
        'It can read the files in its folder, and it may change them as far as its own rules allow. The Agent Hub starts and stops it, but does not hold it back.',
        'Stop ends the tool and what it started. If the tool ended by itself and left another program running, Stop can\'t reach that one.',
        'Before the first start in a folder you see exactly what will run, and you decide.',
        'Your chats are only kept while VS Code is open. Closing a chat deletes it here. The tool may keep its own copy.'].map((x) => el('li', null, x))));
  }

  // ---------- One chat ----------
  const store = (id) => { if (!chats.has(id)) chats.set(id, { entries: new Map(), log: el('div', { class: 'entries' }), draft: '' }); return chats.get(id); };

  function entryNode(id, e) {
    const s = chatOf(id);
    const label = e.kind === 'you' ? 'You' : e.kind === 'text' ? agentOf(s?.agent)?.name || 'Answer' : LABELS[e.kind] || 'Note';
    e.body = el('div', { class: 'body' });
    e.body.textContent = e.text;
    e.node = el('div', { class: `entry ${Object.hasOwn(LABELS, e.kind) || e.kind === 'you' ? e.kind : 'text'}` }, el('span', { class: 'by' }, label), e.body,
      ['text', 'error'].includes(e.kind) && el('button', { class: 'quiet copy', 'aria-label': `Copy: ${label}`, onclick: () => navigator.clipboard.writeText(e.text).then(() => news('Copied.'), () => news('That could not be copied.')) }, 'Copy'));
    return e.node;
  }

  function add({ id, entries, first, all }) {
    const chat = store(id);
    const follow = atEnd();
    if (all) { chat.entries.clear(); chat.log.replaceChildren(); }
    for (const x of entries) {
      const old = chat.entries.get(x.n);
      if (old && x.more) { old.text += x.text; old.body.append(x.text); } else if (old) { old.text = x.text; old.body.textContent = x.text; } else {
        const e = { kind: String(x.kind), text: String(x.text) };
        chat.entries.set(x.n, e);
        if (x.kind === 'gone') chat.log.prepend(entryNode(id, e)); else chat.log.append(entryNode(id, e));
        if (x.kind === 'you' && !all && page.asked?.id === id) { // it was taken, so the box is free again
          chat.draft = '';
          if (chosen.chat === id) page.c.box.value = '';
          page.asked = null;
        }
      }
    }
    for (const [n, e] of chat.entries) if (n > 0 && n < first) { e.node.remove(); chat.entries.delete(n); }
    if (chosen.chat === id) drawChat(follow);
  }

  let shownLinks = '';
  const atEnd = () => page.c.log.scrollHeight - page.c.log.scrollTop - page.c.log.clientHeight < 40;
  function drawChat(follow = atEnd()) {
    const s = chatOf(chosen.chat);
    if (!s) return;
    const { c } = page, a = agentOf(s.agent), chat = store(s.id), terminal = s.mode === 'terminal';
    set(c.name, a?.name || 'Tool');
    set(c.state, STATES[s.state] || '');
    c.state.className = `tag ${COLORS[s.state] || ''}${s.state === 'working' ? ' moving' : ''}`;
    set(c.folder, `Folder: ${s.cwd}`);
    set(c.how, terminal ? 'This one runs in the real terminal of VS Code. You talk to it there.' : 'Quick chat: text only, not a real terminal. It can\'t ask you for a yes in the middle.');
    c.show.hidden = !terminal;
    c.stop.hidden = terminal;
    c.stop.disabled = s.state !== 'working';
    set(c.close, terminal ? 'Close terminal' : 'Close chat');
    c.close.title = terminal ? 'Ends the tool in this terminal' : 'Ends the tool and deletes this chat here';
    for (const x of [c.log, c.form]) x.hidden = terminal;
    c.send.disabled = busy(s) || !state.trusted;
    if (c.log.firstChild !== chat.log) c.log.replaceChildren(chat.log);
    if (!chat.entries.size) {
      if (!chat.log.firstChild) chat.log.append(el('p', { class: 'empty' }, `Ask ${a?.name || 'the tool'} something about the files in "${last(s.cwd)}". For example: "Explain in simple words what this project does."`));
    } else chat.log.querySelector('.empty')?.remove();
    const now = JSON.stringify([s.id, s.links]);
    if (now !== shownLinks) {
      shownLinks = now;
      refill(c.links, s.links.length > 0 && el('b', null, 'Addresses in this chat'), s.links.map((link, n) => button(link, `link-${n}`, () => send('link', { id: s.id, n }), 'link')));
    }
    c.links.hidden = !s.links.length;
    if (follow) c.log.scrollTop = c.log.scrollHeight; // unless you scrolled up to read something
    count();
  }

  function count() {
    const { c } = page, most = state.most.letters, { length } = c.box.value;
    const chat = chats.get(chosen.chat);
    if (chat) chat.draft = c.box.value;
    c.hint.classList.toggle('wrong', length > most);
    set(c.hint, length > most - 2000 ? `${length} of ${most} letters` : 'Enter sends. Shift+Enter starts a new line.');
  }

  function ask() {
    const s = chatOf(chosen.chat), text = page.c.box.value;
    if (!s || busy(s) || !text.trim()) return;
    if (text.length > state.most.letters) return news('That is too long. Make it shorter first.');
    page.asked = { id: s.id };
    send('ask', { id: s.id, text });
  }

  // ---------- Bringing everything up to date ----------
  function choose(what, byHand) {
    chosen = { agent: what.agent ?? null, chat: what.chat ?? null };
    if (byHand) document.body.dataset.view = 'main';
    if (chosen.chat) { page.c.box.value = store(chosen.chat).draft; drawnTool = ''; }
    draw();
    if (chosen.chat) page.c.log.scrollTop = page.c.log.scrollHeight;
    if (byHand && chosen.chat && chatOf(chosen.chat)?.mode === 'chat') page.c.box.focus({ preventScroll: true });
    else if (byHand && getComputedStyle(page.side).display === 'none') page.back.focus();
  }

  function draw() {
    if (chosen.chat && !chatOf(chosen.chat)) { // closed
      chosen = { agent: state.agents.find((a) => a.id === page.lastAgent)?.id ?? null, chat: null };
      document.body.dataset.view = 'list';
    }
    if (!chosen.chat && !agentOf(chosen.agent)) chosen.agent = (state.agents.find((a) => a.found && !a.off) || state.agents.find((a) => !a.off) || state.agents[0]).id;
    page.lastAgent = chosen.chat ? chatOf(chosen.chat).agent : chosen.agent;
    document.body.classList.toggle('still', !!state.still);
    page.safe.hidden = state.trusted;
    page.chatBox.hidden = !state.sessions.length;
    page.drawChats(state.sessions.map((s) => ({ id: s.id, name: s.title || agentOf(s.agent)?.name || 'Tool', more: `${s.title ? `${agentOf(s.agent)?.name || 'Tool'}, ` : ''}${last(s.cwd)}`, word: STATES[s.state] || '', color: s.state })));
    const row = (a) => ({ id: a.id, name: a.name, more: a.company, word: a.status, color: a.status });
    page.drawAgents(state.agents.filter((a) => !a.off).map(row));
    page.drawHidden(state.agents.filter((a) => a.off).map(row));
    page.hiddenBox.hidden = !state.agents.some((a) => a.off);
    page.tool.hidden = !!chosen.chat;
    page.chat.hidden = !chosen.chat;
    if (chosen.chat) drawChat(); else drawTool();
  }

  let heard = new Map(); // chat id -> the state that was last read out
  function readOut() {
    for (const s of state.sessions) {
      if (heard.get(s.id) === s.state) continue;
      const name = agentOf(s.agent)?.name || 'The tool';
      if (heard.has(s.id)) news({ working: `${name} is working.`, done: `${name} is done.`, error: `${name} had a problem.`, stopped: `${name} has stopped.` }[s.state] || '');
    }
    heard = new Map(state.sessions.map((s) => [s.id, s.state]));
  }

  window.addEventListener('message', ({ data }) => {
    if (data?.type === 'hub-state') {
      const begin = !state;
      state = data;
      if (begin) { build(); document.body.dataset.view = 'list'; }
      for (const id of chats.keys()) if (!chatOf(id)) chats.delete(id);
      draw();
      readOut();
    } else if (!state) return;
    else if (data?.type === 'hub-add') add(data);
    else if (data?.type === 'hub-show') { if (data.id ? chatOf(data.id) : agentOf(data.agent)) choose(data.id ? { chat: data.id } : { agent: data.agent }, true); }
    else if (data?.type === 'hub-note') { if (page.asked && (!data.id || data.id === page.asked.id)) page.asked = null; news(String(data.text)); }
  });
  app.append(el('p', { class: 'help' }, 'Looking for AI tools on this computer...'));
  send('ready');
})();
