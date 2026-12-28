import { createRoot } from 'react-dom/client';
import { Game } from './game/Game';
import './ui/festival.css'; // first, so the styles of single screens can build on it
import { App } from './ui/App';
import { loadFont } from './ui/font';

loadFont();

const root = document.getElementById('root')!;
const canvas = document.createElement('canvas');
canvas.className = 'world';
document.body.prepend(canvas);
try {
  const game = new Game(canvas);
  // Only for testing: open the page with ?debug to reach the game from the browser's console
  if (location.search.includes('debug')) Object.assign(window, { festival: game });
  createRoot(root).render(<App game={game} />);
} catch (error) {
  console.error(error);
  root.innerHTML = '<div class="broken"><h1>Smidge can\'t draw the stage</h1><p>This game needs 3D graphics (WebGL). Turn on hardware acceleration in your browser or VS Code settings, then open the game again.</p></div>';
}
