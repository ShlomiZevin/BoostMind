// The notes' shapes ('x' = paper, top line first). Side B is the mirror. No four-cell shapes: our own set.
const S = {
  one: ['x'], two: ['xx'], three: ['xxx'],
  corner: ['x.', 'xx'],        // a note with a folded corner
  bite: ['x.x', 'xxx'],        // a bite torn out of the top
  tab: ['xx.', 'xxx'],         // a wide note with a tab
  step: ['xx..', '.xxx'],      // two notes stuck together, a step
  hook: ['x..', 'x..', 'xxx'], // a long margin torn along
};
const mirror = a => a.map(r => [...r].reverse().join(''));
const cells = a => a.flatMap((r, y) => [...r].map((c, x) => c === 'x' ? [x, y] : 0).filter(Boolean));
module.exports = { S, mirror, cells };
