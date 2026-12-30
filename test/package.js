// Tests for the packer: what goes into smidge-vscode.vsix, how it is described, and that mistakes in a finished file are found.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, temp } = require('./fake-vscode');
const { TYPES, files, tagsOf, manifest, pack, open, check, checkEntries } = require(path.join(ROOT, 'tools', 'package'));

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
let made;
const packed = () => (made ??= pack()); // it has 9 MB in it, so once is enough
// The same package with something changed. change gets a Map of name -> content
let opened;
const spoiled = (change) => { const inside = new Map(opened ??= open(packed())); change(inside); return checkEntries([...inside]); };
const text = (x) => Buffer.from(x);

test('package: the finished file has everything it needs and nothing else', () => {
  assert.deepEqual(check(packed()), []);
  const names = open(packed()).map(([name]) => name);
  for (const name of ['extension/package.json', 'extension/README.md', 'extension/CHANGELOG.md', 'extension/media/icon.png', 'extension/media/festival/LICENSES.txt', 'extension/media/festival/songs/LICENSE.txt']) assert.ok(names.includes(name), name);
  assert.ok(pack().equals(packed()), 'the same files have to give the same package');
});

test('package: mistakes in a finished file are found', () => {
  const finds = (change, words) => { const wrong = spoiled(change); assert.ok(wrong.some((x) => words.test(x)), `${words} is not in: ${wrong.join(' | ')}`); };
  finds((x) => x.delete('extension/src/hub.js'), /src\/hub\.js is missing, and extension\/src\/extension\.js needs it/);
  finds((x) => x.delete('extension/themes/smidge-ember.json'), /smidge-ember\.json is missing, and package\.json needs it/);
  finds((x) => x.delete('extension/icons/js.svg'), /js\.svg is missing, and extension\/icons\/icon-theme\.json needs it/);
  finds((x) => x.delete('extension/media/festival/festival.js'), /festival\.js is missing, and extension\/media\/festival\/index\.html needs it/);
  finds((x) => x.delete('extension.vsixmanifest'), /description does not fit/);
  finds((x) => x.set('extension/README.md', text('old')), /README\.md is not the same as on the disk/);
  for (const name of ['extension/node_modules/three/index.js', 'extension/test/unit.js', 'extension/smidge-festival/src/main.tsx', 'extension/media/festival/festival.js.map', 'extension/.env', 'extension/src/.git/config', 'extension/media/notes.txt', 'extension/src/../../x.js', 'extension/tools/package.js']) {
    finds((x) => x.set(name, text('x')), /does not belong in there/);
  }
  const folder = ['C:', 'Users', 'somebody', 'game'];
  finds((x) => x.set('extension/src/hub.js', text(`// ${folder.join('/')}`)), /hub\.js has the address of a private folder/);
  finds((x) => x.set('extension/src/hub.js', text(JSON.stringify(folder.join('\\')))), /hub\.js has the address of a private folder/);
  finds((x) => x.set('extension/src/hub.js', text(`x = '${'sk-ant-'}${'a'.repeat(30)}'`)), /looks like a password/);
  assert.match(check(packed().subarray(0, 5000))[0], /can't be opened/);
  const broken = Buffer.from(packed());
  broken[200] ^= 255;
  assert.match(check(broken)[0], /can't be opened/);
});

test('package: the description has the entries of a Marketplace package', () => {
  const words = open(packed()).find(([name]) => name === 'extension.vsixmanifest')[1].toString('utf8');
  const value = (id) => new RegExp(`<Property Id="Microsoft\\.VisualStudio\\.${id.replace(/\./g, '\\.')}" Value="([^"]*)"/>`).exec(words)?.[1];
  const asset = (type) => new RegExp(`<Asset Type="Microsoft\\.VisualStudio\\.${type.replace(/\./g, '\\.')}" Path="([^"]*)" Addressable="true"/>`).exec(words)?.[1];
  assert.match(words, new RegExp(`<Identity Language="en-US" Id="${pkg.name}" Version="${pkg.version}" Publisher="${pkg.publisher}"/>`));
  assert.deepEqual([value('Code.Engine'), value('Code.ExtensionKind'), value('Code.ExecutesCode')], [pkg.engines.vscode, 'ui', 'true']);
  assert.deepEqual(['Source', 'Getstarted', 'GitHub', 'Support', 'Learn'].map((x) => value(`Services.Links.${x}`)), [pkg.repository.url, pkg.repository.url, pkg.repository.url, pkg.bugs.url, pkg.homepage]);
  assert.deepEqual([asset('Code.Manifest'), asset('Services.Content.Details'), asset('Services.Content.Changelog'), asset('Services.Icons.Default')], ['extension/package.json', 'extension/README.md', 'extension/CHANGELOG.md', 'extension/media/icon.png']);
  assert.match(words, /<Icon>extension\/media\/icon\.png<\/Icon>/);
  assert.equal(/<Tags>(.*)<\/Tags>/.exec(words)[1], [...pkg.keywords, 'theme', 'color-theme', 'icon-theme'].join(','));
  assert.ok(tagsOf(pkg).length <= 30, 'the Marketplace takes at most 30');
  assert.ok(!/undefined|null|NaN/.test(words));
  // Every link goes to this project, and there is only one
  for (const link of [pkg.repository.url, pkg.bugs.url, pkg.homepage]) assert.ok(link.startsWith('https://github.com/Nheopixelated/smidge.vscode'), link);
});

test('package: a licence file is shipped as soon as there is one, and no licence is invented', () => {
  const here = files().includes('LICENSE');
  assert.equal(here, fs.existsSync(path.join(ROOT, 'LICENSE')));
  assert.equal(/<License>/.test(manifest(pkg, files().map((f) => `extension/${f}`))), false); // LICENSE without an ending is not its name inside
  const words = manifest(pkg, ['extension/LICENSE.txt']);
  assert.match(words, /<License>extension\/LICENSE\.txt<\/License>/);
  assert.match(words, /Microsoft\.VisualStudio\.Services\.Content\.License" Path="extension\/LICENSE\.txt"/);

  // A small project of its own, with a licence and with files that Windows and macOS leave behind
  const root = temp();
  const put = (name, content = 'x') => { fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); fs.writeFileSync(path.join(root, name), content); };
  put('package.json', JSON.stringify({ name: 'a', displayName: '<A> & "b"', description: 'd', version: '1.0.0', publisher: 'p', categories: ['Themes'], extensionKind: ['ui'], engines: { vscode: '^1.0.0' } }));
  for (const name of ['README.md', 'LICENSE', 'src/b.js', 'src/a.js', 'src/.DS_Store', 'media/Thumbs.db', 'media/a.css', 'themes/desktop.ini', 'themes/a.json', 'icons/a.svg', 'hooks/a.ps1']) put(name);
  assert.deepEqual(files(root), ['package.json', 'README.md', 'LICENSE', 'src/a.js', 'src/b.js', 'media/a.css', 'themes/a.json', 'icons/a.svg', 'hooks/a.ps1']);
  const data = pack(root);
  assert.deepEqual(check(data, root), []);
  const inside = new Map(open(data));
  assert.ok(inside.has('extension/LICENSE.txt'));
  assert.match(inside.get('extension.vsixmanifest').toString(), /<DisplayName>&lt;A&gt; &amp; &quot;b&quot;<\/DisplayName>/);
});

test('package: the icon is a square picture that the Marketplace takes', () => {
  assert.match(pkg.icon, /\.png$/);
  const icon = fs.readFileSync(path.join(ROOT, pkg.icon));
  assert.equal(icon.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([icon.readUInt32BE(16), icon.readUInt32BE(20)], [256, 256]);
  assert.ok(Object.hasOwn(TYPES, '.png'));
});

test('package: the changelog begins with the newest version and leaves none out', () => {
  const log = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
  const versions = [...log.matchAll(/^## \[(.+?)\](?: - (\d{4}-\d\d-\d\d))?$/gm)].map(([, version, day]) => ({ version, day }));
  const numbers = versions.filter((x) => x.version !== 'Unreleased').map((x) => x.version.split('.').map(Number));
  assert.ok(versions.length === numbers.length || versions[0].version === 'Unreleased');
  assert.ok(versions.some((x) => x.version === pkg.version), `${pkg.version} is not in the changelog`);
  for (const [i, x] of numbers.entries()) if (i) assert.ok(numbers[i - 1][0] - x[0] || numbers[i - 1][1] - x[1] || numbers[i - 1][2] - x[2], 'twice');
  assert.deepEqual(numbers, [...numbers].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]));
  for (const x of versions) assert.ok(x.version === 'Unreleased' || x.day, `${x.version} has no day`);
});
