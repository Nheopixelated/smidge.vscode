// Ready-made quests, sorted by project type. Add your own lines here!
// Each one is: [size, what to do]. Sizes are small, medium or big.
const IDEAS = {
  empty: [
    ['small', 'Tell Claude three things you like, and ask for a tiny project idea'],
    ['small', 'Make a web page that says hello to you by name'],
    ['medium', 'Make a page with a button that shows a random joke'],
    ['medium', 'Make a page that rolls a dice when you click it'],
    ['big', 'Make a tiny clicker game with a score']
  ],
  web: [
    ['small', 'Change the page title that shows on the browser tab'],
    ['small', 'Pick a new background colour for your page'],
    ['small', 'Add a picture you like to the page'],
    ['small', 'Add a small emoji icon to the browser tab'],
    ['small', 'Make a button change colour when the mouse is over it'],
    ['medium', 'Add a button that makes something happen when you click it'],
    ['medium', 'Make the page look good on a phone'],
    ['medium', 'Add a dark and light mode switch'],
    ['medium', 'Make something move or fade in with a gentle animation'],
    ['medium', 'Add a second page and a link to it'],
    ['big', 'Make the page remember something after you refresh it'],
    ['big', 'Hide a secret surprise on the page for visitors to find'],
    ['big', 'Add a tiny game to your page']
  ],
  node: [
    ['small', 'Change some words your project shows and see them update'],
    ['small', 'Ask Claude to explain what package.json does'],
    ['small', 'Find the main file of your project and read its first 20 lines'],
    ['medium', 'Show a friendly message when something goes wrong'],
    ['medium', 'Add a loading message for something slow'],
    ['medium', 'Change the colours to match your own style'],
    ['big', 'Add a new page or screen'],
    ['big', 'Make your project save something and load it again later']
  ],
  python: [
    ['small', 'Make your program greet the player by name'],
    ['small', 'Change a message your program prints'],
    ['small', 'Ask Claude to explain one line you do not understand'],
    ['medium', 'Ask the player a question and react to the answer'],
    ['medium', 'Add a random surprise with the random tool'],
    ['medium', 'Keep the program from crashing when someone types something silly'],
    ['big', 'Save a high score to a file and show it next time'],
    ['big', 'Turn your program into a small text adventure']
  ],
  extension: [
    ['small', 'Change one of the things Smidge says (media/companion.js)'],
    ['small', "Give Smidge's hat a new colour (media/mascot.js)"],
    ['small', 'Add your own quest idea to the list (src/ideas.js)'],
    ['small', 'Invent a new boss name (src/save.js)'],
    ['medium', 'Draw a new pixel icon for a file type (tools/build-icons.js)'],
    ['medium', 'Add a new achievement (src/save.js)'],
    ['big', 'Ask Claude to help you give Smidge a brand new animation']
  ],
  any: [
    ['small', 'Ask Claude to explain your project like you are 10'],
    ['small', 'Rename something with a confusing name'],
    ['small', 'Write down three ideas for your project in a notes file'],
    ['small', 'Open a file you have never opened and guess what it does'],
    ['small', 'Look at an old version of a file with Open Timeline'],
    ['medium', 'Write a short README that says what your project does'],
    ['medium', 'Fix one small thing that has been bugging you'],
    ['medium', 'Show your project to someone and write down what they say'],
    ['big', 'Add one feature you have been dreaming about'],
    ['big', 'Ask Claude to review your project and fix the top problem']
  ]
};

const shuffled = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Picks up to three new quests: ideally one of each size, and ones made for
// this kind of project before the general ones.
function pickQuests(kind, used) {
  const taken = new Set(used.map((t) => t.toLowerCase()));
  const fresh = (list) => shuffled(list || []).filter(([, title]) => !taken.has(title.toLowerCase()));
  // General ideas talk about "your project", so they don't fit an empty folder.
  const pool = kind === 'empty' ? fresh(IDEAS.empty) : [...(kind === 'any' ? [] : fresh(IDEAS[kind])), ...fresh(IDEAS.any)];
  const picked = [];
  for (const size of ['small', 'medium', 'big']) {
    const match = pool.find(([s]) => s === size);
    if (match) picked.push(match);
  }
  for (const idea of pool) if (picked.length < 3 && !picked.includes(idea)) picked.push(idea);
  return picked.map(([size, title]) => ({ size, title }));
}

module.exports = { IDEAS, pickQuests };
