// Fewer movements: asked for in the computer's own settings, or in VS Code's ("Reduce Motion"), which puts a class on the page.
// Read it each time, because both can change while the game is open
const query = window.matchMedia('(prefers-reduced-motion: reduce)');
export const calm = { get matches() { return query.matches || document.body.classList.contains('vscode-reduce-motion'); } };
