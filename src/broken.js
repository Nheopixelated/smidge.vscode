// When the folder for the saves can't be made, nothing works. The panels say so, instead of staying empty
const vscode = require('vscode');
const crypto = require('crypto');
const { checkup } = require('./checkup');

function sayBroken(context) {
  const { Uri, window } = vscode;
  const resolveWebviewView = ({ webview }) => {
    const nonce = crypto.randomBytes(16).toString('base64');
    webview.options = { enableScripts: true, localResourceRoots: [Uri.joinPath(context.extensionUri, 'media')] };
    webview.onDidReceiveMessage((msg) => { if (msg?.type === 'checkup') return checkup(context); });
    webview.html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'">
<link rel="stylesheet" href="${webview.asWebviewUri(Uri.joinPath(context.extensionUri, 'media', 'arcade.css'))}">
<title>smidge.vscode</title>
</head>
<body>
<main id="app">
<p>smidge.vscode can't start, because it can't make the folder for your saves. The check tells you what you can do.</p>
<p><button class="main">Check for problems</button></p>
</main>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.querySelector('button').addEventListener('click', () => vscode.postMessage({ type: 'checkup' }));
</script>
</body>
</html>`;
  };
  for (const place of ['mascot', 'dashboard']) context.subscriptions.push(window.registerWebviewViewProvider(`cursedArcade.${place}`, { resolveWebviewView }));
}

module.exports = { sayBroken };
