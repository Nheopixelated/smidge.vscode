// Packs the extension into one installable file: smidge-vscode.vsix
// (A .vsix is just a .zip with a small description file inside.) It can also open such a file and look for mistakes.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const OUT = 'smidge-vscode.vsix';
const INCLUDE = ['package.json', 'README.md', 'CHANGELOG.md', 'LICENSE', 'src', 'media', 'themes', 'icons', 'hooks'];
const OPTIONAL = ['CHANGELOG.md', 'LICENSE'];
// Windows and macOS put these beside your files without asking
const JUNK = /^(\.|Thumbs\.db$|desktop\.ini$)/i;
const TYPES = {
  '.json': 'application/json', '.vsixmanifest': 'text/xml', '.md': 'text/markdown', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.ps1': 'text/plain', '.html': 'text/html', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary'
};

const readPackage = (root) => JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// A licence without an ending would open as an unknown file, so it gets one, the same as in Microsoft's own packer
const nameInside = (file) => `extension/${file === 'LICENSE' ? 'LICENSE.txt' : file}`;

function list(root, rel) {
  const full = path.join(root, rel);
  if (!fs.statSync(full).isDirectory()) return [rel];
  return fs.readdirSync(full).filter((name) => !JUNK.test(name)).sort().flatMap((name) => list(root, `${rel}/${name}`)); // sorted, so every computer packs in the same order
}
const files = (root = ROOT) => INCLUDE.filter((name) => !OPTIONAL.includes(name) || fs.existsSync(path.join(root, name))).flatMap((name) => list(root, name));

// ---------- The description for VS Code and the Marketplace ----------
// The same entries as Microsoft's packer vsce writes (src/package.ts in microsoft/vscode-vsce)
function tagsOf(pkg) {
  const has = (what) => pkg.contributes?.[what]?.length > 0;
  return [...new Set([...(pkg.keywords ?? []), ...(has('themes') ? ['theme', 'color-theme'] : []), ...(has('iconThemes') ? ['theme', 'icon-theme'] : [])])];
}

function manifest(pkg, names) {
  const property = (id, value) => (value ? `\n      <Property Id="Microsoft.VisualStudio.${id}" Value="${xml(value)}"/>` : '');
  const asset = (type, name) => (names.includes(name) ? `\n    <Asset Type="Microsoft.VisualStudio.${type}" Path="${xml(name)}" Addressable="true"/>` : '');
  const source = pkg.repository?.url;
  const icon = pkg.icon && nameInside(pkg.icon), license = names.includes('extension/LICENSE.txt') && 'extension/LICENSE.txt';
  return `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="${xml(pkg.name)}" Version="${xml(pkg.version)}" Publisher="${xml(pkg.publisher)}"/>
    <DisplayName>${xml(pkg.displayName)}</DisplayName>
    <Description xml:space="preserve">${xml(pkg.description)}</Description>
    <Tags>${xml(tagsOf(pkg).join(','))}</Tags>
    <Categories>${xml(pkg.categories.join(','))}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>${property('Code.Engine', pkg.engines.vscode)}${property('Code.ExtensionKind', pkg.extensionKind.join(','))}${property('Code.ExecutesCode', pkg.main && 'true')
}${property('Services.Links.Source', source)}${property('Services.Links.Getstarted', source)}${property('Services.Links.GitHub', /^https:\/\/github\.com\//.test(source) && source)
}${property('Services.Links.Support', pkg.bugs?.url)}${property('Services.Links.Learn', pkg.homepage)}${property('Services.GitHubFlavoredMarkdown', 'true')}${property('Services.Content.Pricing', 'Free')}
    </Properties>${license ? `\n    <License>${license}</License>` : ''}${icon ? `\n    <Icon>${xml(icon)}</Icon>` : ''}
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
  <Dependencies/>
  <Assets>${asset('Code.Manifest', 'extension/package.json')}${asset('Services.Content.Details', 'extension/README.md')}${asset('Services.Content.Changelog', 'extension/CHANGELOG.md')
}${license ? asset('Services.Content.License', license) : ''}${icon ? asset('Services.Icons.Default', icon) : ''}
  </Assets>
</PackageManifest>
`;
}

const contentTypes = () => `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${Object.entries(TYPES).map(([ending, type]) => `<Default Extension="${ending}" ContentType="${type}"/>`).join('')}</Types>
`;

// ---------- Writing the file ----------
const DATE = 0x5d9b; // a fixed date (2026-12-27), so the same code always packs the same way

function zip(entries) {
  const parts = [];
  const index = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const packed = zlib.deflateRawSync(data);
    const nameBytes = Buffer.from(name);
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); // zip version
    common.writeUInt16LE(0x0800, 2); // names are UTF-8
    common.writeUInt16LE(8, 4); // compressed with "deflate"
    common.writeUInt16LE(0, 6);
    common.writeUInt16LE(DATE, 8);
    common.writeUInt32LE(zlib.crc32(data), 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(nameBytes.length, 22);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), common, nameBytes, packed);

    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, tail, nameBytes);
    offset += 4 + common.length + nameBytes.length + packed.length;
  }
  const directory = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

function pack(root = ROOT) {
  const pkg = readPackage(root), all = files(root);
  return zip([
    ['extension.vsixmanifest', Buffer.from(manifest(pkg, all.map(nameInside)))],
    ['[Content_Types].xml', Buffer.from(contentTypes())],
    ...all.map((f) => [nameInside(f), fs.readFileSync(path.join(root, f))])
  ]);
}

// ---------- Looking into a finished file ----------
// Gives a list of [name, content], read the way every zip program does it: from the index at the end
function open(data) {
  const end = data.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error('this is not a .vsix file, or its end is missing');
  const out = [];
  let at = data.readUInt32LE(end + 16);
  for (let left = data.readUInt16LE(end + 10); left > 0; left--) {
    if (data.readUInt32LE(at) !== 0x02014b50) throw new Error('its list of files is damaged');
    const [crc, packed, size] = [16, 20, 24].map((n) => data.readUInt32LE(at + n));
    const [long, extra, note] = [28, 30, 32].map((n) => data.readUInt16LE(at + n));
    const start = data.readUInt32LE(at + 42), name = data.toString('utf8', at + 46, at + 46 + long);
    const from = start + 30 + data.readUInt16LE(start + 26) + data.readUInt16LE(start + 28);
    const raw = data.subarray(from, from + packed), content = data.readUInt16LE(at + 10) === 8 ? zlib.inflateRawSync(raw) : raw;
    if (content.length !== size || zlib.crc32(content) !== crc) throw new Error(`${name} is damaged`);
    out.push([name, content]);
    at += 46 + long + extra + note;
  }
  return out;
}

// What may be where. Everything else was put there by mistake: sources of the game, tests, maps, node_modules, private files
const ALLOWED = [
  /^extension\.vsixmanifest$/, /^\[Content_Types\]\.xml$/, /^extension\/(package\.json|README\.md|CHANGELOG\.md|LICENSE\.txt)$/,
  /^extension\/src\/([a-z][\w-]*\/)*[\w-]+\.js$/, /^extension\/hooks\/[\w-]+\.ps1$/, /^extension\/themes\/[\w-]+\.json$/, /^extension\/icons\/[\w-]+\.(svg|json)$/,
  /^extension\/media\/[\w-]+\.(js|css|svg|png)$/, /^extension\/media\/guide\/[\w-]+\.(jpg|png)$/,
  /^extension\/media\/festival\/(index\.html|festival\.(js|css)|LICENSES\.txt)$/, /^extension\/media\/festival\/songs\/([\w-]+\.js|LICENSE\.txt)$/, /^extension\/media\/festival\/smidge\/(README\.txt|[\w-]+\.(glb|png))$/
];
const NEVER = /(^|\/)(node_modules|tests?|robots|\.[^/]*)(\/|$)|\.(map|tsx?|vsix|log|pem|key|env)$/i;
const PRIVATE = [
  [/[a-z]:[\\/]{1,2}users[\\/]{1,2}(?!you\b|name\b|public\b)[\w.-]+/i, 'the address of a private folder'], [/\/(?:home|Users)\/(?!you\b|name\b)[a-z][\w.-]*\//, 'the address of a private folder'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'], [/\b(?:sk-ant-[\w-]{16,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|npm_\w{36}|AKIA[A-Z0-9]{16})\b/, 'something that looks like a password']
];

// Every file that package.json names
function named(pkg) {
  const c = pkg.contributes ?? {};
  return [
    pkg.main, pkg.icon, ...(c.themes ?? []).map((t) => t.path), ...(c.iconThemes ?? []).map((t) => t.path), ...Object.values(c.viewsContainers ?? {}).flat().map((v) => v.icon),
    ...(c.walkthroughs ?? []).flatMap((w) => w.steps).flatMap((s) => [s.media?.image, s.media?.svg, s.media?.markdown])
  ].filter((x) => typeof x === 'string').map((x) => x.replace(/^\.\//, ''));
}

// Gives a list of everything that is wrong with a finished file. An empty list is good
function check(data, root = ROOT) {
  try { return checkEntries(open(data), root); } catch (error) { return [`It can't be opened: ${error.message}`]; }
}
function checkEntries(entries, root = ROOT) {
  const wrong = [];
  const inside = new Map(entries);
  if (new Set(entries.map(([name]) => name.toLowerCase())).size !== entries.length) wrong.push('Two files have the same name');
  for (const [name, content] of entries) {
    if (NEVER.test(name) || !ALLOWED.some((ok) => ok.test(name))) wrong.push(`${name} does not belong in there`);
    const ending = path.posix.extname(name);
    if (ending !== '.xml' && !Object.hasOwn(TYPES, ending)) wrong.push(`${name} has an ending without a type`);
    if (!/\.(png|jpg|glb)$/.test(name)) for (const [sign, what] of PRIVATE) if (sign.test(content.toString('utf8'))) wrong.push(`${name} has ${what} in it`);
  }

  // The same as on the disk, nothing more and nothing less
  const wanted = new Map(files(root).map((f) => [nameInside(f), f]));
  for (const [name, f] of wanted) {
    if (!inside.has(name)) wrong.push(`${name} is missing`);
    else if (!inside.get(name).equals(fs.readFileSync(path.join(root, f)))) wrong.push(`${name} is not the same as on the disk`);
  }
  for (const [name] of entries) if (name.startsWith('extension/') && !wanted.has(name)) wrong.push(`${name} is not on the disk`);

  const asJson = (content) => { try { return JSON.parse(content); } catch { return null; } };
  const pkg = asJson(inside.get('extension/package.json'));
  if (!pkg) return [...wrong, 'Its package.json can\'t be read'];
  const need = (name, who) => { if (!inside.has(name)) wrong.push(`${name} is missing, and ${who} needs it`); };
  for (const file of named(pkg)) need(`extension/${file}`, 'package.json');
  for (const { path: file } of pkg.contributes?.iconThemes ?? []) {
    const from = `extension/${file.replace(/^\.\//, '')}`;
    for (const { iconPath } of Object.values((asJson(inside.get(from)) ?? {}).iconDefinitions ?? {})) need(path.posix.join(path.posix.dirname(from), iconPath), from);
  }
  for (const [name, content] of entries) {
    if (/^extension\/src\/.*\.js$/.test(name)) for (const [, to] of content.toString('utf8').matchAll(/\brequire\('(\.[^']+)'\)/g)) need(`${path.posix.join(path.posix.dirname(name), to).replace(/\.js$/, '')}.js`, name);
    if (/\.html$/.test(name)) for (const [, to] of content.toString('utf8').matchAll(/(?:src|href)="\.\/([^"]+)"/g)) need(path.posix.join(path.posix.dirname(name), to), name);
  }
  const words = inside.get('extension.vsixmanifest')?.toString('utf8') ?? '';
  if (words !== manifest(pkg, [...wanted.keys()])) wrong.push('Its description does not fit its package.json');
  for (const [, name] of words.matchAll(/<Asset [^>]*Path="([^"]+)"/g)) need(name, 'the description');
  return [...new Set(wrong)];
}

if (require.main === module) {
  const data = pack();
  fs.writeFileSync(path.join(ROOT, OUT), data);
  console.log(`Packed ${open(data).length} files into ${OUT} (${Math.round(data.length / 1024)} KB).`);
}

module.exports = { OUT, TYPES, files, tagsOf, manifest, contentTypes, zip, pack, open, check, checkEntries };
