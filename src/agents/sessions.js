// The chats of the Agent Hub. Each one has its own tool, folder, program and text, and nothing of it is ever written to a file.
// A question starts the program once. It answers, stops, and the next question goes on with the same chat where the tool can do that.
const path = require('path');
const { provider, wantsSignIn } = require('./providers');
const { refuse, plain, links, redact } = require('./guard');

const MAX_OPEN = 12;
const MAX_WORKING = 4;
const MAX_QUESTION = 20000;
const MAX_TEXT = 400 * 1024; // of one chat, in bytes
const MAX_ENTRY = 60000; // letters. A longer answer goes on in a new entry, so old parts can go
const MAX_RAW = 8 * 1024 * 1024; // of one answer. Most of it is not text, but the wrapping around each small piece and what the tool read

const no = (text) => ({ ok: false, text });
const busy = (s) => s.state === 'working' || s.state === 'stopping';

// A tool of your own simply gets the question and prints its answer
const OWN_CHAT = { args: () => [], prompt: 'stdin', plain: true };

class Sessions {
  // tool(id) gives the tool, find(tool) its program, and allow({ tool, program, args, cwd, mode }) is the last question before it starts.
  // onChange(id, entry) comes with every change. entry is only there for new text: more means "add this to the entry with the same n"
  constructor({ find, start, now = Date.now, onChange = () => {}, tool = provider, allow = async () => true }) {
    Object.assign(this, { find, start, now, onChange, tool, allow });
    this.all = new Map();
    this.count = 0;
  }

  chatOf(tool) { return tool?.command ? tool.chat : tool?.mode === 'chat' ? OWN_CHAT : null; }

  // The words the program gets, without the question
  words(tool, session) { return [...(tool.command ? [] : tool.args), ...this.chatOf(tool).args({ session })]; }

  create({ agent, mode, cwd } = {}) {
    const tool = typeof agent === 'string' ? this.tool(agent) : null;
    if (!tool || mode !== 'chat' || !this.chatOf(tool)) return no('This tool has no quick chat.');
    if (typeof cwd !== 'string' || !path.isAbsolute(cwd)) return no('Choose a folder first.');
    if (this.all.size >= MAX_OPEN) return no(`${MAX_OPEN} chats are open. Close one first.`);
    const id = `chat-${++this.count}`;
    const s = { id, agent, mode, cwd, state: 'ready', title: '', started: this.now(), last: this.now(), entries: [], links: [], error: null, needsSignIn: false, session: null, next: 1, size: 0, turn: null };
    this.all.set(id, s);
    this.onChange(id);
    return s;
  }

  get(id) { return this.all.get(id); }
  list() { return [...this.all.values()].map(({ id, agent, mode, cwd, state, title, started, last, links: found, needsSignIn }) => ({ id, agent, mode, cwd, state, title, started, last, links: found, needsSignIn })); }
  get working() { return [...this.all.values()].filter(busy).length; }

  set(s, state) {
    s.state = state;
    s.last = this.now();
    this.onChange(s.id);
  }

  // ---------- Text ----------
  add(s, kind, text) {
    const entry = { n: s.next++, kind, text };
    s.entries.push(entry);
    s.size += Buffer.byteLength(text);
    this.trim(s);
    this.onChange(s.id, { ...entry });
    return entry;
  }

  // The oldest text goes first, and the chat says so
  trim(s) {
    let gone = false;
    while (s.size > MAX_TEXT - 200 && s.entries.length > 1) {
      const [old] = s.entries.splice(s.entries[0].kind === 'gone' ? 1 : 0, 1);
      s.size -= Buffer.byteLength(old.text);
      gone = true;
    }
    if (!gone || s.entries[0]?.kind === 'gone') return;
    const note = { n: 0, kind: 'gone', text: 'The oldest part of this chat was taken away to save memory.' };
    s.entries.unshift(note);
    s.size += Buffer.byteLength(note.text);
    this.onChange(s.id, { ...note });
  }

  // One piece of the answer that is being written
  piece(s, turn, text) {
    if (!text) return;
    if (turn.open && turn.open.text.length + text.length > MAX_ENTRY) { this.seal(s, turn.open); turn.open = null; turn.split = true; }
    if (!turn.open) { turn.open = this.add(s, 'text', text); return; }
    turn.open.text += text;
    s.size += Buffer.byteLength(text);
    this.trim(s);
    this.onChange(s.id, { n: turn.open.n, kind: 'text', text, more: true });
  }

  // The complete message. When its pieces were already shown it takes their place, so nothing is there twice
  message(s, turn, text) {
    const shown = turn.open;
    if (turn.split || shown?.text === text) return this.endEntry(s, turn);
    for (let i = 0; i < text.length; i += MAX_ENTRY) {
      const part = text.slice(i, i + MAX_ENTRY);
      if (i > 0 || !shown) turn.open = this.add(s, 'text', part);
      else {
        s.size += Buffer.byteLength(part) - Buffer.byteLength(shown.text);
        shown.text = part;
        this.trim(s);
        this.onChange(s.id, { n: shown.n, kind: 'text', text: part });
      }
      this.seal(s, turn.open);
    }
    this.endEntry(s, turn);
  }

  // What comes next is a new entry
  endEntry(s, turn) {
    if (turn.open) this.seal(s, turn.open);
    turn.open = null;
    turn.split = false;
  }

  // An entry that is complete can have its addresses looked up. Their places in the list never change
  seal(s, entry) {
    for (const link of links(entry.text)) if (s.links.length < 50 && !s.links.includes(link)) s.links.push(link);
  }

  // ---------- One question ----------
  async ask(id, question) {
    const s = this.all.get(id);
    if (!s) return no('This chat is closed.');
    if (typeof question !== 'string' || !question.trim()) return no('Type a question first.');
    if (question.length > MAX_QUESTION) return no(`That is too long. A question can have ${MAX_QUESTION} letters.`);
    if (busy(s)) return no('Wait for the answer, or press Stop.');
    if (this.working >= MAX_WORKING) return no(`${MAX_WORKING} chats are working. Wait for one of them, or stop one.`);
    const tool = this.tool(s.agent);
    const chat = this.chatOf(tool);
    if (!chat) return no('This tool is not here any more.');

    const text = question.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
    if (!text) return no('Type a question first.');
    const turn = { open: null, split: false, run: null, state: { errors: '' }, said: false, done: false, failed: null };
    s.turn = turn;
    s.error = null;
    this.set(s, 'working');
    const over = () => s.turn !== turn || this.all.get(id) !== s; // stopped or closed in the meantime
    const back = (words) => { if (!over()) { s.turn = null; this.set(s, 'ready'); } return no(words); };

    let program;
    const args = this.words(tool, s.session);
    try {
      program = await this.find(tool);
      if (over()) return no('Stopped.');
      if (!program) return back(`${tool.name} was not found on this computer.`);
      const wrong = refuse(program.file, [...program.before, ...args]);
      if (wrong) return back(wrong);
      if (!(await this.allow({ tool, program, args: this.words(tool, null), cwd: s.cwd, mode: 'chat' }))) return back('Not started.');
      if (over()) return no('Stopped.');
    } catch { return back('The tool could not be checked. Please try again.'); }

    if (!s.title) s.title = text.replace(/\s+/g, ' ').slice(0, 60);
    this.add(s, 'you', plain(text));
    turn.run = this.start({
      file: program.file, before: program.before, args: chat.prompt === 'arg' ? [...chat.promptWord(text), ...args] : args,
      cwd: s.cwd, input: chat.prompt === 'stdin' ? text : undefined, limit: chat.plain ? undefined : MAX_RAW,
      onLine: (line) => { if (!over()) this.hear(s, turn, chat, line); },
      onError: (words) => { if (turn.state.errors.length < 8000) turn.state.errors += words; },
      onEnd: (info) => { if (!over()) this.finish(s, turn, tool, chat, info); }
    });
    return { ok: true };
  }

  hear(s, turn, chat, line) {
    let events;
    if (chat.plain) events = [{ kind: 'text', text: `${line}\n`, more: true }];
    else {
      let data;
      try { data = JSON.parse(line); } catch { return; } // a loose word between the lines
      try { events = chat.read(data, turn.state); } catch { return; }
    }
    for (const event of events) this.take(s, turn, event);
  }

  take(s, turn, event) {
    if (event.kind === 'session') { s.session = event.id; return; }
    if (event.kind === 'done') { turn.done = true; return; }
    const text = plain(event.text);
    if (!text) return;
    if (event.kind === 'text') {
      if (text.trim()) turn.said = true;
      if (event.more) this.piece(s, turn, text); else this.message(s, turn, text);
      return;
    }
    this.endEntry(s, turn);
    if (event.kind === 'error') {
      if (turn.failed === text) return; // some tools say it twice
      turn.failed = text;
      turn.said = true;
      this.fail(s, text);
      return;
    }
    turn.said = true;
    this.add(s, event.kind, text.slice(0, 1000));
  }

  fail(s, text) {
    const tool = this.tool(s.agent);
    s.error = text.slice(0, 4000);
    s.needsSignIn = !!tool?.signIn && wantsSignIn(text);
    this.add(s, 'error', s.needsSignIn ? `${s.error}\n\n${tool.signIn}` : s.error);
  }

  finish(s, turn, tool, chat, info) {
    this.endEntry(s, turn);
    s.turn = null;
    if (info.cut) {
      this.add(s, 'note', `${info.cut} You can ask for a shorter one.`);
      return this.set(s, 'stopped');
    }
    if (info.stopped || s.state === 'stopping') {
      this.add(s, 'note', info.error || 'You stopped this answer.');
      return this.set(s, 'stopped');
    }
    if (info.skipped) this.add(s, 'note', 'A very long line was left out.');
    let bad = !!info.error || !!info.code || !!info.signal || (!!turn.failed && !turn.done);
    if (bad && !turn.failed) {
      for (const event of chat.end?.(info.code, turn.state) ?? []) this.take(s, turn, event);
      if (!turn.failed) {
        const last = redact(plain(turn.state.errors)).trim().slice(-2000);
        this.fail(s, [info.error || `${tool.name} stopped by itself${info.code === null ? '' : ` with number ${info.code}`}.`, last].filter(Boolean).join('\n\n'));
      }
    } else if (!bad) {
      s.needsSignIn = false;
      if (!turn.said) this.add(s, 'note', `${tool.name} gave an empty answer. Try it in the real terminal, there you can see what it needs.`);
    }
    this.set(s, bad ? 'error' : 'done');
  }

  // ---------- Stopping ----------
  stop(id) {
    const s = this.all.get(id);
    if (!s || s.state !== 'working') return false;
    if (s.turn?.run) {
      this.set(s, 'stopping');
      s.turn.run.stop();
      return true;
    }
    s.turn = null; // its program is still being looked for. It will not start any more
    this.set(s, 'stopped');
    return true;
  }

  // Closing forgets the chat
  close(id) {
    const s = this.all.get(id);
    if (!s) return false;
    this.all.delete(id);
    s.turn?.run?.stop();
    s.turn = null;
    this.onChange(id);
    return true;
  }

  dispose() { for (const id of [...this.all.keys()]) this.close(id); }
}

module.exports = { Sessions, MAX_QUESTION, MAX_OPEN };
