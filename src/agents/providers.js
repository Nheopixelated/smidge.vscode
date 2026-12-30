// The AI tools the Agent Hub knows. A new one needs an entry here, a pretend one in test/fakes/agent.js and nothing else.
// tried: false means that nobody could try it with the real tool yet, and the page says so.
//
// chat is only there for tools with a documented way to answer one question and stop. read() turns one line of their
// output into events: { kind: 'text' | 'step' | 'session' | 'refused' | 'done' | 'error', text?, id?, more? }.
// more: true is a piece of an answer that is still being written. The complete text may follow without it.
const path = require('path');

const thing = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const text = (x) => (typeof x === 'string' ? x : '');
const list = (x) => (Array.isArray(x) ? x : []);
const short = (x) => { const one = text(x).replace(/\s+/g, ' ').trim(); return one.length > 160 ? `${one.slice(0, 160)}...` : one; };
const say = (kind, words, more) => (words ? [{ kind, text: words, ...(more && { more: true }) }] : []);
const chatId = (x) => (typeof x === 'string' && /^\w[\w.:-]{0,199}$/.test(x) ? [{ kind: 'session', id: x }] : []);
const input = (x) => { const i = thing(x); return short(i.command ?? i.CommandLine ?? i.file_path ?? i.path ?? i.AbsolutePath ?? i.pattern ?? i.url ?? i.query ?? i.description); };
const step = (name, about) => say('step', [short(name), about].filter(Boolean).join(': '));
const reason = (x, otherwise) => text(x) || text(thing(x).message) || otherwise;

// Is the tool only missing its sign-in?
const wantsSignIn = (words) => /\b(log ?in|sign ?in|logged out|not logged in|unauthori[sz]ed|authenticat\w*|api key|credentials?)\b/i.test(words);

// A question that starts with "-" must never be read as a word that changes how the tool works
const promptWord = (question) => (/^\s*-/.test(question) ? [`--prompt=${question}`] : ['-p', question]);

const home = (env, platform) => (platform === 'win32' ? env.USERPROFILE : env.HOME);
const at = (base, ...parts) => (base ? [path.join(base, ...parts)] : []);
const usual = (env, platform) => [
  ...at(home(env, platform), '.local', 'bin'),
  ...(platform === 'win32' ? at(env.APPDATA, 'npm') : ['/usr/local/bin', '/opt/homebrew/bin', ...at(home(env, platform), '.npm-global', 'bin')])
];

// ---------- Codex: https://learn.chatgpt.com/docs/non-interactive-mode ----------
const codex = {
  // read-only: looser rules in somebody's own setup must not count here without them seeing it
  args: ({ session } = {}) => ['exec', '--json', '--sandbox', 'read-only', ...(session ? ['resume', session] : []), '-'],
  prompt: 'stdin',
  read(event) {
    const e = thing(event), item = thing(e.item);
    if (e.type === 'thread.started') return chatId(e.thread_id);
    if (e.type === 'turn.completed') return [{ kind: 'done' }];
    if (e.type === 'turn.failed') return say('error', reason(e.error, 'Codex could not finish this.'));
    if (e.type === 'error') return say('error', reason(e.message, 'Codex had a problem.'));
    if (e.type !== 'item.completed') return [];
    if (item.type === 'agent_message') return say('text', text(item.text));
    if (item.type === 'command_execution') return item.status === 'declined' ? say('refused', short(item.command) || 'a command') : step('Command', short(item.command));
    if (item.type === 'file_change') {
      const files = list(item.changes).map((c) => short(thing(c).path)).filter(Boolean).slice(0, 5).join(', ');
      return item.status === 'declined' ? say('refused', `change ${files || 'a file'}`) : step('Changed', files || 'a file');
    }
    if (item.type === 'mcp_tool_call') return step(text(item.tool) || 'Tool');
    if (item.type === 'web_search') return step('Web search', short(item.query));
    return [];
  },
  end: (code, state) => (code && /trusted directory|git[ -]repo/i.test(text(state?.errors))
    ? say('error', 'Codex only answers here when it knows this folder. Open Codex once in the real terminal in this folder and tell it that you trust the folder, then try again.') : [])
};

// ---------- Claude Code ----------
const claude = {
  // manual: a looser way of working in somebody's settings must not count here without them seeing it
  args: ({ session } = {}) => ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-mode', 'manual', ...(session ? ['--resume', session] : [])],
  prompt: 'stdin',
  read(event, state = {}) {
    const e = thing(event);
    if (e.parent_tool_use_id) return []; // a helper of Claude's own. Its words would mix with the answer
    if (e.type === 'system') return e.subtype === 'init' ? chatId(e.session_id) : [];
    if (e.type === 'stream_event') {
      const inner = thing(e.event), delta = thing(inner.delta);
      return inner.type === 'content_block_delta' && delta.type === 'text_delta' ? say('text', text(delta.text), true) : [];
    }
    if (e.type === 'assistant') return list(thing(e.message).content).map(thing).flatMap((part) => {
      if (part.type === 'text' && text(part.text)) { state.said = true; return say('text', text(part.text)); }
      return part.type === 'tool_use' ? step(text(part.name) || 'Tool', input(part.input)) : [];
    });
    if (e.type !== 'result') return [];
    const denied = list(e.permission_denials).map(thing).flatMap((d) => say('refused', [short(d.tool_name) || 'something', input(d.tool_input)].filter(Boolean).join(': ')));
    if (e.is_error) return [...chatId(e.session_id), ...denied, ...say('error', text(e.result) || list(e.errors).map(text).filter(Boolean).join('\n') || 'Claude could not finish this.')];
    return [...chatId(e.session_id), ...(state.said ? [] : say('text', text(e.result))), ...denied, { kind: 'done' }];
  }
};

// ---------- GitHub Copilot ----------
// GitHub does not describe these lines. This follows what two open source programs read. Unknown lines are left out quietly.
const copilot = {
  args: ({ session } = {}) => ['--output-format', 'json', '--no-auto-update', ...(session ? [`--resume=${session}`] : [])],
  prompt: 'arg',
  promptWord,
  read(event) {
    const e = thing(event), data = thing(e.data);
    if (e.type === 'assistant.message_delta') return say('text', text(data.deltaContent), true);
    if (e.type === 'assistant.message') return say('text', text(data.content));
    if (e.type === 'tool.execution_start') return step(text(data.toolName) || 'Tool', input(data.arguments));
    if (e.type === 'session.error') return say('error', reason(data.message, 'Copilot had a problem.'));
    if (e.type === 'result') return [...chatId(e.sessionId), ...(e.exitCode ? [] : [{ kind: 'done' }])];
    return [];
  }
};

// ---------- Antigravity: https://antigravity.google/docs/cli/headless.md ----------
const agy = {
  // default: on its own it may choose a way of working that changes files without asking
  args: ({ session } = {}) => ['--output-format', 'stream-json', '--mode', 'default', ...(session ? ['--conversation', session] : [])],
  prompt: 'arg',
  promptWord,
  read(event, state = {}) {
    const e = thing(event);
    if (e.event === 'init') return chatId(e.conversation_id);
    if (e.event === 'step_update') {
      const s = thing(e.step_update);
      if (s.step_type === 'agent_response') { if (text(s.text_delta).trim()) state.said = true; return say('text', text(s.text_delta), true); }
      return s.step_type === 'tool' && s.state !== 'ACTIVE' ? step(text(s.tool_name) || 'Tool', input(thing(s.tool_info).parameters)) : [];
    }
    if (e.event !== 'result') return [];
    const r = thing(e.result);
    if (r.status === 'SUCCESS') return [...chatId(r.conversation_id), ...(state.said ? [] : say('text', text(r.response).trim())), { kind: 'done' }];
    return text(r.status) ? [...chatId(r.conversation_id), ...say('error', reason(r.error, 'Antigravity could not finish this.'))] : [];
  }
};

const QUICK = 'In a quick chat it can\'t ask you anything. What would need your yes does not happen. Use the terminal for that.';
const TERMINAL_ONLY = 'It has no quick chat here. It opens in the real terminal.';

const PROVIDERS = [
  {
    id: 'codex', name: 'Codex', company: 'OpenAI', command: 'codex', tried: false, chat: codex, terminal: { args: [] },
    about: 'Reads your project, answers questions and writes code.',
    folders: usual, npm: { packages: ['@openai/codex'], bin: 'codex' }, install: 'https://github.com/openai/codex',
    signIn: 'Open Codex in the terminal once and sign in there.',
    limits: ['In a quick chat Codex only reads. To let it change files, open it in the terminal.', QUICK, 'It wants a folder that it trusts or that uses Git.']
  },
  {
    id: 'claude', name: 'Claude Code', company: 'Anthropic', command: 'claude', tried: true, chat: claude, terminal: { args: [] },
    about: 'Reads your project, answers questions and writes code.',
    folders: usual, npm: { packages: ['@anthropic-ai/claude-code'], bin: 'claude' }, install: 'https://code.claude.com/docs/en/setup',
    signIn: 'Open Claude Code in the terminal once and sign in there.',
    limits: [QUICK, 'Rules in your own Claude settings count here too.', 'These chats do not show up in the Claude panel at the side.']
  },
  {
    id: 'copilot', name: 'GitHub Copilot', company: 'GitHub', command: 'copilot', tried: false, chat: copilot, terminal: { args: [] },
    about: 'Answers questions and writes code. It needs a Copilot plan.',
    skip: /copilot-shim[\\/]?$/i, // comes with VS Code and only offers to install the real one
    folders: (env, platform) => [...usual(env, platform), ...(platform === 'win32' ? at(env.LOCALAPPDATA, 'GitHubCopilotCLI') : [])],
    npm: { packages: ['@github/copilot'], bin: 'copilot' }, install: 'https://docs.github.com/copilot/how-tos/copilot-cli',
    signIn: 'Open Copilot in the terminal once and type /login there.',
    limits: [QUICK, 'GitHub does not describe its answers for other programs, so some lines may be missing here.']
  },
  {
    id: 'agy', name: 'Antigravity', company: 'Google', command: 'agy', tried: false, chat: agy, terminal: { args: [] },
    about: 'Google\'s helper for code. It answers questions and changes files.',
    folders: (env, platform) => [...usual(env, platform), ...(platform === 'win32' ? at(env.LOCALAPPDATA, 'agy', 'bin') : [])],
    npm: null, install: 'https://antigravity.google/docs/cli/install',
    signIn: 'Open Antigravity in the terminal once and sign in there.',
    limits: [QUICK, 'Some people report empty answers outside a real terminal.']
  },
  {
    id: 'gemini', name: 'Gemini CLI', company: 'Google', command: 'gemini', tried: false, chat: null, terminal: { args: [] },
    about: 'Works on your project in the terminal.',
    folders: usual, npm: { packages: ['@google/gemini-cli'], bin: 'gemini' }, install: 'https://github.com/google-gemini/gemini-cli',
    signIn: 'It asks you to sign in when it opens.', limits: [TERMINAL_ONLY]
  },
  {
    id: 'grok', name: 'Grok Build', company: 'xAI', command: 'grok', tried: false, chat: null, terminal: { args: [] },
    about: 'Works on your project in the terminal.',
    folders: (env, platform) => [...at(home(env, platform), '.grok', 'bin'), ...usual(env, platform)],
    npm: null, install: 'https://docs.x.ai/build/overview',
    signIn: 'It asks you to sign in when it opens.', limits: [TERMINAL_ONLY]
  },
  {
    id: 'qwen', name: 'Qwen Code', company: 'Alibaba', command: 'qwen', tried: false, chat: null, terminal: { args: [] },
    about: 'Works on your project in the terminal.',
    folders: usual, npm: { packages: ['@qwen-code/qwen-code'], bin: 'qwen' }, install: 'https://qwenlm.github.io/qwen-code-docs/en/users/quickstart/',
    signIn: 'It asks you to sign in when it opens.', limits: [TERMINAL_ONLY]
  },
  {
    id: 'opencode', name: 'OpenCode', company: 'OpenCode', command: 'opencode', tried: false, chat: null, terminal: { args: [] },
    about: 'Works in the terminal with AI models from many companies.',
    folders: (env, platform) => [...at(home(env, platform), '.opencode', 'bin'), ...usual(env, platform)],
    npm: { packages: ['@opencode/cli', 'opencode-ai'], bin: 'opencode' }, install: 'https://opencode.ai/docs/',
    signIn: 'Type /connect in it to choose a company and sign in.', limits: [TERMINAL_ONLY]
  },
  {
    id: 'aider', name: 'Aider', company: 'Aider', command: 'aider', tried: false, chat: null, terminal: { args: [] },
    about: 'Changes your files and saves each step with Git.',
    folders: usual, npm: null, install: 'https://aider.chat/docs/install.html',
    signIn: 'It needs a key from an AI company. Its own page explains how.', limits: [TERMINAL_ONLY]
  }
];

const byId = new Map(PROVIDERS.map((p) => [p.id, p]));
const provider = (id) => (typeof id === 'string' ? byId.get(id) ?? null : null);

module.exports = { PROVIDERS, provider, wantsSignIn };
