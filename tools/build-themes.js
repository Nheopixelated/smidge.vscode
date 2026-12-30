// Writes themes/<id>.json for every ready theme in src/themes.js. Run it after a change there.
// With --check it writes nothing, and ends with an error when a file is not what src/themes.js says.
//   node tools/build-themes.js [--check]
const fs = require('fs');
const path = require('path');
const { THEMES } = require('../src/themes');

const ROOT = path.join(__dirname, '..');

// Which words in a file get which color. The names come from CODE in src/themes.js. Further down wins
const SCOPES = [
  ['variable', ['variable', 'meta.definition.variable', 'support.variable', 'entity.name.variable', 'meta.template.expression', 'meta.embedded', 'string.unquoted.html']],
  ['punctuation', ['punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator', 'punctuation.section']],
  ['comment', ['comment', 'punctuation.definition.comment', 'string.quoted.docstring', 'markup.quote']],
  ['string', ['string', 'punctuation.definition.string', 'string.template', 'markup.inline.raw', 'markup.fenced_code.block.markdown', 'support.constant.property-value.css', 'support.constant.font-name.css']],
  ['escape', ['string.regexp', 'constant.character.escape', 'constant.character.entity', 'punctuation.definition.entity', 'constant.other.placeholder', 'constant.character.format.placeholder.other.python']],
  ['number', ['constant.numeric', 'constant.language', 'constant.other', 'support.constant', 'keyword.other.unit', 'variable.other.constant.property', 'variable.other.enummember', 'constant.other.color']],
  ['keyword', ['keyword', 'keyword.control', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python', 'storage.type', 'storage.modifier', 'keyword.control.at-rule.css', 'punctuation.definition.keyword.css']],
  ['operator', ['keyword.operator', 'punctuation.accessor', 'storage.type.function.arrow', 'punctuation.separator.key-value', 'keyword.operator.combinator.css']],
  ['function', ['entity.name.function', 'support.function', 'meta.function-call.generic', 'entity.name.function.decorator', 'meta.decorator', 'punctuation.decorator', 'support.function.misc.css']],
  ['type', ['entity.name.type', 'entity.name.class', 'support.class', 'support.type', 'entity.other.inherited-class', 'entity.name.namespace', 'entity.name.type.module']],
  ['parameter', ['variable.parameter', 'variable.parameter.function.language.python', 'variable.css', 'variable.argument.css']],
  ['self', ['variable.language', 'variable.language.this', 'variable.language.special.self.python', 'variable.parameter.function.language.special.self.python']],
  ['property', ['variable.other.property', 'variable.other.object.property', 'meta.object-literal.key', 'support.type.property-name', 'support.type.property-name.json', 'support.type.vendored.property-name.css', 'meta.object.member', 'support.variable.property']],
  ['tag', ['entity.name.tag', 'punctuation.definition.tag', 'entity.name.tag.css', 'entity.name.tag.wildcard.css', 'punctuation.definition.list.begin.markdown']],
  ['attribute', ['entity.other.attribute-name', 'entity.other.attribute-name.class.css', 'entity.other.attribute-name.id.css', 'entity.other.attribute-name.pseudo-class.css', 'entity.other.attribute-name.pseudo-element.css']],
  ['heading', ['markup.heading', 'entity.name.section', 'punctuation.definition.heading.markdown'], 'bold'],
  ['link', ['markup.underline.link', 'string.other.link', 'constant.other.reference.link']]
];
// What the language itself knows about a word, for example from TypeScript
const MEANINGS = {
  function: ['function', 'method', 'macro', 'decorator'], type: ['class', 'interface', 'type', 'typeParameter', 'enum', 'namespace', 'struct'],
  parameter: ['parameter'], property: ['property'], variable: ['variable'], number: ['enumMember', 'number'], string: ['string'], comment: ['comment']
};

const sorted = (x) => Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)));

function build(theme) {
  const { vscode, code, style } = theme;
  const rule = (scope, foreground, fontStyle) => ({ scope, settings: { ...(foreground && { foreground }), ...(fontStyle && { fontStyle }) } });
  const file = {
    $schema: 'vscode://schemas/color-theme',
    name: `smidge: ${theme.name}`,
    type: theme.dark ? 'dark' : 'light',
    semanticHighlighting: true,
    colors: sorted(vscode),
    tokenColors: [
      ...SCOPES.map(([name, scope, look]) => rule(scope, code[name], look || style[name])),
      rule(['markup.bold'], '', 'bold'),
      rule(['markup.italic'], '', 'italic'),
      rule(['markup.strikethrough'], '', 'strikethrough'),
      rule(['markup.inserted'], vscode['gitDecoration.addedResourceForeground']),
      rule(['markup.changed'], vscode['gitDecoration.modifiedResourceForeground']),
      rule(['markup.deleted'], vscode['gitDecoration.deletedResourceForeground']),
      rule(['invalid'], vscode.errorForeground, 'underline')
    ],
    semanticTokenColors: sorted({
      ...Object.fromEntries(Object.entries(MEANINGS).flatMap(([name, kinds]) => kinds.map((kind) => [kind, style[name] ? { foreground: code[name], fontStyle: style[name] } : code[name]]))),
      '*.deprecated': { fontStyle: 'strikethrough' }
    })
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

// Git may turn the line ends around on Windows, so only the text counts
const read = (file) => { try { return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); } catch { return null; } };

function run(checking) {
  const wrong = [];
  const dir = path.join(ROOT, 'themes');
  for (const theme of THEMES) {
    const file = path.join(dir, `${theme.id}.json`), text = build(theme);
    if (read(file) === text) continue;
    if (checking) wrong.push(`themes/${theme.id}.json is not up to date`);
    else fs.writeFileSync(file, text);
  }
  for (const name of fs.readdirSync(dir)) {
    if (/^smidge-.*\.json$/.test(name) && !THEMES.some((t) => `${t.id}.json` === name)) wrong.push(`themes/${name} belongs to no theme`);
  }
  // VS Code only shows a theme that also stands in package.json
  const known = JSON.parse(read(path.join(ROOT, 'package.json'))).contributes.themes;
  for (const t of THEMES) {
    const entry = known.find((k) => k.id === t.id);
    if (entry?.label !== `smidge: ${t.name}` || entry.uiTheme !== (t.dark ? 'vs-dark' : 'vs') || entry.path !== `./themes/${t.id}.json`) wrong.push(`package.json does not have the right line for ${t.id}`);
  }
  return wrong;
}

module.exports = { build };

if (require.main === module) {
  const wrong = run(process.argv.includes('--check'));
  if (wrong.length) {
    console.error(`${wrong.join('\n')}\nRun: node tools/build-themes.js`);
    process.exitCode = 1;
  } else console.log(`${THEMES.length} themes are up to date.`);
}
