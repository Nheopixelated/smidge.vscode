// A pretend AI helper for tests. It never goes online and never changes a file of your project.
//
//   node agent.js codex exec --json          who it plays: the first argument, or FAKE_AGENT
//   FAKE_MODE=slow node agent.js claude -p   how it behaves: FAKE_MODE, or a word like fake:slow in the question
//
// Who:  codex, claude, copilot, agy, plain (only text)
// How:  normal, slow, endless, huge (one line of 3 MB), crash, error, broken (half and wrong lines), deaf (does not stop when asked),
//       child (starts a program of its own), nasty (looks like secrets, HTML and terminal codes), denied (was not allowed to do something),
//       silent (says nothing and stays), empty (says nothing and ends well)
//
// FAKE_LOG=file   writes down how it was started, one JSON line each time
// FAKE_PIDS=file  writes down its own process number and its child's, so a test can see that both are gone
// Nothing here runs longer than FAKE_LIMIT seconds (60), so a broken test leaves nothing behind.
//
// The shape of the lines comes from the official pages of Codex, Claude Code and Antigravity (July to December 2026).
// GitHub does not describe the lines of Copilot. Those come from two open source programs that read them.
const fs = require('fs');
const { spawn } = require('child_process');

const WHO = ['codex', 'claude', 'copilot', 'agy', 'plain'];
let args = process.argv.slice(2);
const who = WHO.includes(args[0]) ? args.shift() : WHO.includes(process.env.FAKE_AGENT) ? process.env.FAKE_AGENT : 'plain';
const LIMIT = Number(process.env.FAKE_LIMIT || 60) * 1000;
const note = (file, text) => { if (file) fs.appendFileSync(file, `${text}\n`); };

if (args[0] === 'fake-child') { // the program that the pretend helper starts itself
  setTimeout(() => process.exit(0), LIMIT);
} else if (args.some((a) => ['--version', '-V', '-v', 'version'].includes(a))) {
  note(process.env.FAKE_LOG, JSON.stringify({ who, mode: 'version', args, typed: '', folder: process.cwd(), names: [] }));
  console.log({ codex: 'codex-cli 0.0.1', claude: '0.0.1 (Claude Code)', copilot: 'GitHub Copilot CLI 0.0.1', agy: '0.0.1', plain: 'plain 0.0.1' }[who]);
} else {
  setTimeout(() => process.exit(9), LIMIT).unref();
  note(process.env.FAKE_PIDS, process.pid);
  readQuestion().then(answer);
}

// The question comes in through stdin or as the last argument, like with the real ones
function readQuestion() {
  return new Promise((done) => {
    if (process.stdin.isTTY) return done('');
    let text = '';
    const ready = () => { clearTimeout(timer); done(text); };
    const timer = setTimeout(ready, 1500); // somebody left stdin open and sends nothing
    process.stdin.setEncoding('utf8').on('data', (x) => { text += x; }).on('end', ready).on('error', ready);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Waits when nobody reads fast enough, so "endless" can't fill the memory
const out = (text) => new Promise((r) => { if (process.stdout.write(text)) r(); else process.stdout.once('drain', r); });
const line = (x) => out(`${JSON.stringify(x)}\n`);
process.stdout.on('error', () => process.exit(0)); // nobody listens any more

// How each helper says the same things
function voice(session) {
  const usage = { input_tokens: 12, output_tokens: 5 };
  let step = 0;
  let item = 0;
  const agy = (x) => line({ event: 'step_update', step_update: { conversation_id: session, step_index: step, ...x } });
  return {
    codex: {
      start: async () => { await line({ type: 'thread.started', thread_id: session }); await line({ type: 'turn.started' }); },
      tool: async (command, text) => {
        const id = `item_${item++}`;
        await line({ type: 'item.started', item: { id, type: 'command_execution', command, aggregated_output: '', exit_code: null, status: 'in_progress' } });
        await line({ type: 'item.completed', item: { id, type: 'command_execution', command, aggregated_output: text, exit_code: 0, status: 'completed' } });
      },
      piece: null, // Codex gives whole messages, no pieces
      message: (text) => line({ type: 'item.completed', item: { id: `item_${item++}`, type: 'agent_message', text } }),
      end: () => line({ type: 'turn.completed', usage: { ...usage, cached_input_tokens: 0 } }),
      fail: async (message) => { await line({ type: 'error', message }); await line({ type: 'turn.failed', error: { message } }); }
    },
    claude: {
      start: () => line({ type: 'system', subtype: 'init', cwd: process.cwd(), session_id: session, tools: ['Read'], model: 'fake', permissionMode: 'default' }),
      tool: (command, text) => line({ type: 'assistant', session_id: session, message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_1', name: 'Bash', input: { command } }] } })
        .then(() => line({ type: 'user', session_id: session, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: text }] } })),
      piece: (text) => line({ type: 'stream_event', session_id: session, event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } } }),
      message: (text) => line({ type: 'assistant', session_id: session, message: { role: 'assistant', content: [{ type: 'text', text }] } }),
      end: (text, denied = []) => line({ type: 'result', subtype: 'success', is_error: false, result: text, session_id: session, num_turns: 1, permission_denials: denied, usage }),
      fail: (message) => line({ type: 'result', subtype: 'error_during_execution', is_error: true, result: message, session_id: session, permission_denials: [] })
    },
    copilot: {
      start: () => line({ type: 'assistant.turn_start', data: { turnId: '0' } }),
      tool: async (command, text) => {
        await line({ type: 'tool.execution_start', data: { toolCallId: 'tool-1', toolName: 'bash', arguments: { command } } });
        await line({ type: 'tool.execution_complete', data: { toolCallId: 'tool-1', success: true, result: { content: text, detailedContent: text } } });
      },
      piece: (text) => line({ type: 'assistant.message_delta', data: { messageId: 'msg-1', deltaContent: text } }),
      message: (text) => line({ type: 'assistant.message', data: { messageId: 'msg-1', content: text, toolRequests: [] } }),
      end: async () => { await line({ type: 'assistant.turn_end', data: { turnId: '0' } }); await line({ type: 'result', sessionId: session, exitCode: 0, usage: { sessionDurationMs: 34 } }); },
      fail: async (message) => { await line({ type: 'session.error', data: { errorType: 'query', message } }); await line({ type: 'result', sessionId: session, exitCode: 1 }); }
    },
    agy: { // the word is "event" here, not "type", and the rest sits one level deeper
      start: async () => { await line({ event: 'init', conversation_id: session, init: { cwd: process.cwd(), tools: ['run_command'], permission_mode: 'request-review' } }); await agy({ state: 'DONE', step_type: 'user_input' }); step++; },
      tool: async (command, text) => { await agy({ state: 'DONE', step_type: 'tool', tool_name: 'run_command', tool_info: { name: 'run_command', parameters: { CommandLine: command }, output: text } }); step++; },
      piece: (text) => agy({ state: 'ACTIVE', step_type: 'agent_response', text_delta: text }),
      message: () => agy({ state: 'DONE', step_type: 'agent_response', text_delta: '\n', usage }), // only the rest, never the whole answer again
      end: (text) => line({ event: 'result', result: { conversation_id: session, status: 'SUCCESS', response: `${text}\n`, num_turns: 1, usage } }),
      fail: (message) => line({ event: 'result', result: { conversation_id: session, status: 'ERROR', response: '', error: message, num_turns: 1 } })
    },
    plain: { start: async () => {}, tool: async () => {}, piece: (text) => out(text), message: () => out('\n'), end: async () => {}, fail: async (message) => { process.stderr.write(`Error: ${message}\n`); } }
  }[who];
}

async function answer(typed) {
  // -p text, -p=text, --prompt=text, or simply the last word
  const at = args.findIndex((a) => /^(-p|--print|--prompt)$/.test(a));
  const joined = args.map((a) => /^(?:-p|--print|--prompt)=([\s\S]*)$/.exec(a)?.[1]).find((x) => x !== undefined);
  const question = typed.trim() || (joined ?? (at >= 0 && !args[at + 1]?.startsWith('-') ? args[at + 1] : args.at(-1))) || '';
  const mode = process.env.FAKE_MODE || /\bfake:([a-z]+)/.exec(`${question} ${args.join(' ')}`)?.[1] || 'normal';
  // Only the names of the settings it was given, never what is in them
  note(process.env.FAKE_LOG, JSON.stringify({ who, mode, args, typed, folder: process.cwd(), names: Object.keys(process.env).sort() }));
  // Going on with an older chat gives the same number again, as the real ones do
  const old = args.find((a, i) => /^(--resume|-r|--conversation|resume)$/.test(args[i - 1] ?? '') && !a.startsWith('-')) ?? args.find((a) => a.startsWith('--resume='))?.slice(9);
  const session = old || `fake-${process.pid}-${Date.now()}`;
  const say = voice(session);
  const talk = async (text, pause = 0) => {
    if (say.piece) for (const part of text.match(/\S+\s*|\s+/g) || []) { await say.piece(part); if (pause) await sleep(pause); }
    await say.message(text);
  };
  const reply = `You asked: ${question.slice(0, 200)}`;

  if (mode === 'silent') return sleep(LIMIT);
  if (mode === 'empty') return;
  if (mode === 'deaf') for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) try { process.on(name, () => {}); } catch { /* not on this computer */ }
  await say.start();
  if (mode === 'slow') await sleep(1000);

  if (mode === 'crash') {
    if (say.piece) await say.piece('I was just about to ');
    process.stderr.write('Something inside broke\n');
    process.exitCode = 3; // with exit() the last words could get lost
    return;
  }
  if (mode === 'error') {
    await say.fail('You have reached your limit');
    process.exitCode = 1;
    return;
  }
  if (mode === 'broken') {
    await out('this is not JSON\n{"type":\n\n[]\nnull\n5\n"text"\n{}\n{"type":"brand.new.thing","data":null}\n{"event":"brand_new"}\n{"type":"item.completed"}\n{"type":"stream_event"}\n{"type":"assistant"}\n{"event":"step_update"}\n{"type":"__proto__"}\n');
    const text = 'é and 🧙 in two halves'; // a letter of several bytes, cut in the middle
    const bytes = Buffer.from(`${JSON.stringify({ type: 'ignore.me', text })}\r\n`);
    for (const half of [bytes.subarray(0, 25), bytes.subarray(25)]) { await out(half); await sleep(50); }
  }
  if (mode === 'endless' || mode === 'deaf') {
    for (let i = 0; ; i++) {
      await (say.piece ?? say.message)(`${i} and on and on `);
      if (mode === 'deaf' || i % 200 === 0) await sleep(mode === 'deaf' ? 100 : 1);
    }
  }
  if (mode === 'huge') await talk('x'.repeat(3e6));
  if (mode === 'child') {
    // Detached, because Windows ends a normal child of Node together with Node, and real helpers have children that stay
    const child = spawn(process.execPath, [__filename, who, 'fake-child'], { stdio: 'ignore', windowsHide: true, detached: process.platform === 'win32' });
    note(process.env.FAKE_PIDS, child.pid);
    await talk(`I started program ${child.pid}`);
    return sleep(LIMIT);
  }
  if (mode === 'nasty') {
    // Put together here, so this file itself holds nothing that looks like a secret
    const secrets = [`sk-${'a1B2'.repeat(10)}`, `ghp_${'a1B2'.repeat(9)}`, `AKIA${'A1B2'.repeat(4)}`, `Authorization: Bearer ${'a1B2'.repeat(8)}`, `API_KEY=${'z9'.repeat(12)}`];
    await talk(`${secrets.join('\n')}\n<img src=x onerror="document.title='broken in'"><script>document.title='broken in'</script>\n`
      + '\u001b[2J\u001b[31mred\u001b[0m \u001b]0;new title\u0007 \u001b]8;;https://evil.example\u0007click\u001b]8;;\u0007 \u001b]52;c;aGFja2Vk\u0007 \r\u0000\u202eright to left\u202c\n'
      + '[a link](https://evil.example/?q=1) command:workbench.action.quit file:///C:/Windows vscode://evil.example/run javascript:alert(1)');
    process.stderr.write(`failed with token ${secrets[0]} and ${secrets[3]}\n`);
    await say.end('done');
    process.exitCode = 4; // so the hub shows what was written to stderr
    return;
  }
  await say.tool('echo hello', 'hello\n');
  await talk(reply, mode === 'slow' ? 400 : 5);
  await say.end(reply, mode === 'denied' ? [{ tool_name: 'Write', tool_use_id: 'toolu_2', tool_input: { file_path: 'notes.md' } }] : undefined);
}
