// The money of the game. In code it is "coins", people read and hear "Smidgets".
export const smidgets = (n: number, more = '') => `${n.toLocaleString('en-US')}${more} Smidget${n === 1 ? '' : 's'}`;

// A number of Smidgets, with a small pixel coin in front.
export const Coins = ({ n, plus }: { n: number; plus?: boolean }) => (
  <span className="coins"><svg viewBox="0 0 8 8" aria-hidden="true" shapeRendering="crispEdges"><path d="M2 0h4v1h1v1h1v4h-1v1h-1v1h-4v-1h-1v-1h-1v-4h1v-1h1z" fill="#b8791a" /><path d="M2 1h4v1h1v4h-1v1h-4v-1h-1v-4h1z" fill="#ffd166" /><path d="M3 2h2v1h-1v1h1v2h-2v-1h1v-1h-1z" fill="#8a5510" /></svg>
    {plus && '+'}{n.toLocaleString('en-US')}<span className="unseen"> Smidget{n !== 1 && 's'}</span></span>
);
